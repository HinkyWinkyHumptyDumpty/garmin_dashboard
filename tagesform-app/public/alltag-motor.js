/* Dreiklang · Rechnungen für Alltag und Leistung (Version 8 und 9) – ohne Darstellung.
   Tagesziele (Wasser, Eiweiß, Schritte), Zeitfenster für den Tag, Kohlenhydrate nach Trainingslast, Briefing vor
   Schlüsseleinheiten, Belastung der Beine nach Krafttraining, Schweißrate, Material-Kilometer, Vergleich „mit / ohne“
   und die Wochenbilanz. Läuft im Browser (window.tfAlltagMotor) und auf dem Server (Push, Tests). */
(function (global) {
  'use strict';
  const DAY = 864e5;
  const ms = (s) => Date.parse(s + 'T00:00:00Z');
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  const plus = (d, n) => iso(ms(d) + n * DAY);
  const wtag = (d) => (new Date(ms(d)).getUTCDay() + 6) % 7; // 0 = Montag
  const montag = (d) => plus(d, -wtag(d));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rund = (x, s) => Math.round(x / s) * s;
  const ab = (x, s) => Math.floor(x / s) * s;
  const auf = (x, s) => Math.ceil(x / s) * s;
  const mittel = (v) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);
  const median = (v) => { const x = v.filter((n) => n != null && isFinite(n)).sort((p, q) => p - q); if (!x.length) return null; const h = x.length >> 1; return x.length % 2 ? x[h] : (x[h - 1] + x[h]) / 2; };
  const varianz = (v) => { const m = mittel(v); return v.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, v.length - 1); };
  const uhrzeit = (min) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const minVon = (hhmm) => { const m = /^(\d{1,2}):(\d\d)/.exec(String(hhmm || '')); return m ? +m[1] * 60 + +m[2] : null; };

  /* =====================================================================
     Tagesziele
     ===================================================================== */
  // Wasser: EFSA 2010 – 2,0 l (Frauen) bzw. 2,5 l (Männer) Wasser am Tag, davon etwa ein Fünftel aus dem Essen.
  // Für Training kommt der Schweißverlust dazu: eigene Schweißrate aus Tests, sonst etwa 0,5 l pro Stunde.
  function wasserZiel(o) {
    o = o || {};
    const h = Math.max(0, (+o.trainingMin || 0) / 60), lh = +o.schweissLh > 0 ? +o.schweissLh : 0.5;
    const extra = rund(h * lh * 1000, 100);
    if (+o.eigen > 0) return { ml: Math.round(+o.eigen), basis: Math.round(+o.eigen), extra: 0, quelle: 'eigen' };
    const basis = o.geschlecht === 'w' ? 1600 : o.geschlecht === 'm' ? 2000 : 1800;
    return { ml: rund(basis + extra, 100), basis, extra, quelle: +o.schweissLh > 0 ? 'test' : 'standard' };
  }
  // Eiweiß: Alltag 0,8 g/kg (DGE; ab 65 Jahren 1,0), mit Krafttraining oder viel Ausdauer etwa 1,6 g/kg (Morton et al. 2018)
  function proteinZiel(o) {
    o = o || {};
    const kg = +o.gewicht > 30 ? +o.gewicht : 75;
    if (+o.eigen > 0) return { g: Math.round(+o.eigen), gkg: +(+o.eigen / kg).toFixed(1), quelle: 'eigen' };
    const gkg = o.modus === 'alltag' ? (o.alter >= 65 ? 1.0 : 0.8) : 1.6;
    return { g: rund(gkg * kg, 5), gkg, quelle: o.modus === 'alltag' ? 'alltag' : 'sport' };
  }
  // Schrittziel: fest – oder „dynamisch“: etwas mehr als dein Median der letzten 4 Wochen, an roten Tagen weniger.
  // Gesundheitlich lohnen 6.000–10.000 Schritte am Tag (Paluch et al. 2022) – darum die Grenzen 5.000 bis 12.000.
  function schrittZiel(o) {
    const basis = clamp(Math.round(+o.basis || 8000), 2000, 30000);
    if (!o.dyn) return { ziel: basis, art: 'fest' };
    const v = []; for (let i = 1; i <= 28; i++) { const s = +o.schritte(plus(o.datum, -i)) || 0; if (s > 0) v.push(s); }
    if (v.length < 10) return { ziel: basis, art: 'fest', grund: 'Noch zu wenige Tage mit Schritten – bis dahin gilt dein festes Ziel.' };
    const m = median(v);
    let z = clamp(rund(m + 500, 500), 5000, 12000);
    const rot = o.ampel === 'rot';
    if (rot) z = Math.max(4000, rund(z * 0.8, 500));
    return { ziel: z, art: 'dynamisch', median: Math.round(m), rot };
  }

  /* =====================================================================
     Zeitfenster für den Tag
     ===================================================================== */
  // Schlafenszeit: Aufstehzeit minus Schlafbedarf minus etwa 15 min zum Einschlafen; an roten Tagen 30 min früher.
  // Koffein: bis 8,8 h vor dem Schlafen (Gardiner et al., Sleep Med Rev 2023) · letzte große Mahlzeit 2–3 h vorher
  // (St-Onge et al., Adv Nutr 2016) · Licht dimmen eine Stunde vorher (Chang et al., PNAS 2015) · Tageslicht in der ersten
  // Stunde (Wright et al., Curr Biol 2013) · Konzentration meist am späten Vormittag am besten, Tief nach dem Mittag
  // (Valdez et al. 2012 · Monk, Clin Sports Med 2005).
  function tagesFenster(o) {
    o = o || {};
    const aufMin = o.aufwachMin != null && isFinite(o.aufwachMin) ? Math.round(o.aufwachMin) : 7 * 60;
    const bedarf = clamp(Math.round(+o.schlafbedarfMin || 480), 360, 660);
    const frueher = o.ampel === 'rot' ? 30 : 0;
    // Morgen früher raus (Termin, Montag nach dem Wochenende): die Bettzeit richtet sich nach dem Aufstehen morgen
    const aufMorgen = o.aufMorgenMin != null && isFinite(o.aufMorgenMin) && o.aufMorgenMin < aufMin ? Math.round(o.aufMorgenMin) : aufMin, morgen = aufMin - aufMorgen;
    const bett = aufMorgen + 1440 - bedarf - 15 - frueher; // Minuten ab heute 0 Uhr (über 1440 = nach Mitternacht)
    const basis = {
      auf: aufMin, quelle: o.quelle || (o.aufwachMin != null ? 'eingetragen' : 'standard'), bedarf, frueher, morgen,
      licht: auf(aufMin + 60, 15),
      fokus: [rund(aufMin + 150, 30), rund(aufMin + 330, 30)],
      tief: [rund(aufMin + 390, 30), rund(aufMin + 510, 30)],
    };
    // Version 19: eigene Zeiten – ins Bett (bettMin) und Licht aus (schlafenMin), Minuten ab Mitternacht des Abends
    // (über 1440 = nach Mitternacht). Fehlt eine, folgt sie mit 15 min Abstand. Koffein und Essen richten sich nach dem
    // Einschlafen, Licht dimmen nach dem Zubettgehen. Die Zeiten bleiben, wie du sie gesetzt hast – an roten Tagen oder vor
    // einem frühen Morgen gibt es nur einen Vorschlag (tipp), wenn er mindestens 15 min früher liegt.
    const zeit = (x) => (x != null && x !== '' && isFinite(x) && +x >= 1080 && +x <= 1740 ? Math.round(+x) : null);
    const eB = zeit(o.bettMin), eS = zeit(o.schlafenMin);
    if (eB != null || eS != null) {
      const bettE = eB != null ? eB : eS - 15, schlafenE = Math.max(bettE, eS != null ? eS : eB + 15), b0 = schlafenE - 15;
      const vorschlag = ab(bett, 15), tipp = (frueher || morgen) && vorschlag <= bettE - 15 ? vorschlag : null;
      return Object.assign(basis, { eigen: true, bett: bettE, schlafen: schlafenE, tipp, auto: vorschlag,
        koffein: ab(b0 - 528, 15), essen: ab(b0 - 180, 15), dimmen: ab(Math.min(bettE, b0) - 60, 15) });
    }
    return Object.assign(basis, { eigen: false, bett: ab(bett, 15), schlafen: ab(bett, 15) + 15, tipp: null, auto: ab(bett, 15),
      koffein: ab(bett - 528, 15), essen: ab(bett - 180, 15), dimmen: ab(bett - 60, 15) });
  }
  // Tagestyp für den Alltag: Fokus-Tag, normaler Tag oder Schon-Tag – aus Tune, Schlaf und Check-in
  function tagesTyp(o) {
    o = o || {};
    const bedarf = +o.schlafbedarfMin || 480, sl = o.schlafMin != null ? +o.schlafMin : null;
    let id = o.ampel === 'gruen' ? 'fokus' : o.ampel === 'rot' ? 'schon' : 'normal', grund = '';
    if (sl != null && sl < 0.75 * bedarf && id === 'fokus') { id = 'normal'; grund = 'kurze Nacht'; }
    if (sl != null && sl < 0.6 * bedarf) { id = 'schon'; grund = 'sehr kurze Nacht'; }
    if (o.krank) { id = 'schon'; grund = 'Krankheitsgefühl'; }
    else if (o.stress != null && o.stress <= 2 && id === 'fokus') { id = 'normal'; grund = 'viel Stress'; }
    if (!grund) grund = o.ampel === 'gruen' ? 'Tune grün' : o.ampel === 'rot' ? 'Tune rot' : o.ampel === 'gelb' ? 'Tune gelb' : '';
    return { id, titel: { fokus: 'Fokus-Tag', normal: 'Normaler Tag', schon: 'Schon-Tag' }[id], grund };
  }

  /* =====================================================================
     Kohlenhydrate nach Trainingslast („Fuel for the work required“)
     ===================================================================== */
  // g/kg und Tag nach Thomas, Erdman & Burke (ACSM-Position 2016) bzw. Burke et al. 2011
  const KH_STUFEN = [
    { id: 'leicht', bis: 45, gkg: [3, 5], name: 'Ruhetag oder leichte Bewegung' },
    { id: 'moderat', bis: 90, gkg: [5, 7], name: 'etwa eine Stunde Training' },
    { id: 'hoch', bis: 240, gkg: [6, 10], name: '1,5 bis 4 Stunden Training' },
    { id: 'sehr_hoch', bis: Infinity, gkg: [8, 12], name: 'über 4 Stunden Training' },
  ];
  function khBedarf(o) {
    const kg = +o.gewicht > 30 ? +o.gewicht : 75;
    const min = (o.einheiten || []).reduce((s, e) => s + (e && e.sport !== 'mobil' ? +e.min || 0 : 0), 0);
    const st = KH_STUFEN.find((s) => min < s.bis);
    return { stufe: st.id, name: st.name, gkg: st.gkg.slice(), g: [rund(st.gkg[0] * kg, 10), rund(st.gkg[1] * kg, 10)], minuten: Math.round(min), kg };
  }
  // Schlüsseleinheit: lang, hart und lang genug, Koppeltraining oder Rennen
  function schluessel(e) {
    if (!e) return null;
    if (e.typ === 'rennen') return 'rennen';
    if ((e.sport === 'rad' && e.min >= 150) || (e.sport === 'laufen' && e.min >= 100)) return 'lang';
    if (e.typ === 'koppel' || (e.hart >= 2 && e.min >= 75 && e.sport !== 'schwimmen' && e.sport !== 'kraft')) return 'hart';
    return null;
  }
  // Flaschenrezept: Maltodextrin und Fruktose im Verhältnis 1 : 0,8 (O'Brien et al. 2013, Rowlands et al. 2015)
  function flasche(g) { const malto = rund(g / 1.8, 1); return { g: Math.round(g), malto, frukt: Math.round(g - malto) }; }
  // Briefing vor einer Schlüsseleinheit: heute Abend, morgen früh, unterwegs
  function briefing(o) {
    const e = o.einheit, art = schluessel(e); if (!art) return null;
    const kg = +o.gewicht > 30 ? +o.gewicht : 75, h = e.min / 60, rad = e.sport === 'rad';
    const unterwegs = rad ? [+o.khMin || 60, +o.khMax || 90] : h > 2.5 ? [60, 90] : h >= 1.25 ? [30, 60] : [0, 30];
    const gh = rund((unterwegs[0] + unterwegs[1]) / 2, 5);
    const vorher = art === 'rennen' && h >= 1.5 ? [10, 12] : [7, 10]; // Rennen über 90 min: Carbo-Loading 36–48 h; sonst gut auffüllen
    const fl = Math.min(gh, +o.flascheG > 0 ? +o.flascheG : 60);
    return {
      art, einheit: e, stunden: h, rad,
      abend: { gkg: vorher, g: [rund(vorher[0] * kg, 10), rund(vorher[1] * kg, 10)], loading: art === 'rennen' && h >= 1.5 },
      frueh: { gkg: [1, 2], g: [rund(kg, 10), rund(2 * kg, 10)], vorher: '2–3 h' },
      unterwegs: { gh: unterwegs, ziel: gh, gesamt: rund(gh * Math.max(0, h - 0.25), 10), flasche: flasche(fl), rest: Math.max(0, gh - fl) },
      trinkenMlH: +o.schweissLh > 0 ? rund(Math.min(1000, +o.schweissLh * 1000 * 0.75), 50) : null,
    };
  }

  /* =====================================================================
     Krafttraining und Laufen: Belastung der Beine
     ===================================================================== */
  // Schweres Beintraining verschlechtert Laufökonomie und Leistung bis etwa 48 h (Doma et al., Sports Med 2017).
  // Beinlast = harte Sätze für die Beine × Faktor des Trainingsziels × gefühlte Anstrengung (RPE / 7, ohne Angabe 1).
  const BEINE = ['quad', 'gesaess', 'beinbeuger', 'waden', 'adduktoren', 'abduktoren'];
  const ZIEL_F = { kraft: 1, aufbau: 1, power: 0.8, ausdauer: 0.6, stabil: 0.3 };
  function beinLast(e) {
    const s = (e && e.s) || {}, saetze = BEINE.reduce((x, m) => x + (+s[m] || 0), 0);
    const f = ZIEL_F[e && e.z] != null ? ZIEL_F[e.z] : 0.8, r = e && +e.r >= 1 && +e.r <= 10 ? +e.r / 7 : 1;
    return { saetze, last: +(saetze * f * r).toFixed(1) };
  }
  const HART_LAUF = ['schwelle', 'vo2', 'renntempo', 'fahrtspiel', 'test', 'cruise', 'huegel', 'tempowechsel', 'lang_renn']; // Version 24
  function interferenz(o) { // o: { gym: Log-Einträge, datum, einheiten: geplante Einheiten dieses Tages }
    if (!o || !/^\d{4}-\d\d-\d\d$/.test(o.datum || '')) return null;
    const log = (o.gym || []).filter((e) => e && e.d);
    const summe = (d) => log.filter((e) => e.d === d).reduce((x, e) => { const b = beinLast(e); return { saetze: x.saetze + b.saetze, last: x.last + b.last }; }, { saetze: 0, last: 0 });
    const L0 = summe(o.datum), L1 = summe(plus(o.datum, -1)), L2 = summe(plus(o.datum, -2));
    const lauf = (o.einheiten || []).filter((s) => s && s.sport === 'laufen');
    const hart = lauf.find((s) => s.hart >= 2 || HART_LAUF.includes(s.typ)), lang = lauf.find((s) => s.lang || /^lang/.test(s.typ || ''));
    const quelle = L1.last >= 8 ? ['gestern', L1] : L0.last >= 8 ? ['heute', L0] : L2.last >= 12 ? ['vorgestern', L2] : null;
    if (!quelle || !(hart || lang)) return null;
    return { stufe: hart ? 'warnung' : 'hinweis', wann: quelle[0], saetze: Math.round(quelle[1].saetze), last: +quelle[1].last.toFixed(1), einheit: hart || lang };
  }

  /* =====================================================================
     Schweißrate
     ===================================================================== */
  const BEDINGUNG = { rolle: 'Rolle drinnen', kuehl: 'Draußen kühl (unter 15 °C)', mild: 'Draußen mild (15–25 °C)', hitze: 'Hitze (über 25 °C)' };
  // Verlust = Gewicht vorher − nachher + Getrunkenes − Toilette; Rate = Verlust pro Stunde (Sawka et al., ACSM 2007)
  function schweissRate(t) {
    if (!t || !(+t.min >= 20) || !(+t.vor > 30) || !(+t.nach > 30)) return null;
    const h = +t.min / 60, diff = +t.vor - +t.nach, liter = diff + (+t.ml || 0) / 1000 - (+t.pipi || 0) / 1000;
    const lh = liter / h;
    return { lh: +lh.toFixed(2), liter: +liter.toFixed(2), diffKg: +diff.toFixed(2), pct: +((100 * diff) / +t.vor).toFixed(1), ok: lh >= 0.1 && lh <= 4 };
  }
  function schweissProfil(tests) {
    const L = (tests || []).map((t) => Object.assign({}, t, { r: schweissRate(t) })).filter((t) => t.r && t.r.ok).sort((x, y) => (x.d < y.d ? 1 : -1));
    const je = {};
    Object.keys(BEDINGUNG).forEach((b) => { const v = L.filter((t) => t.b === b).slice(0, 5).map((t) => t.r.lh); if (v.length) je[b] = { lh: +median(v).toFixed(2), n: v.length }; });
    const alle = L.slice(0, 8).map((t) => t.r.lh);
    return { je, gesamt: alle.length ? { lh: +median(alle).toFixed(2), n: alle.length } : null, tests: L };
  }

  /* =====================================================================
     Material: Räder und Laufschuhe
     ===================================================================== */
  const ROLLE = /^(indoor_cycling|virtual_ride)$/, RAD = /(cycling|biking|e_bike|cyclocross)/, TRAIL = /^trail_running$/, LAUF = /^(running|treadmill_running|track_running|indoor_running|virtual_run|street_running|ultra_run)$/;
  function matKat(typ) { typ = typ || ''; return ROLLE.test(typ) ? 'rolle' : RAD.test(typ) ? 'draussen' : TRAIL.test(typ) ? 'trail' : LAUF.test(typ) ? 'strasse' : null; }
  const passt = (it, k) => (it.art === 'rad' ? (k === 'rolle' || k === 'draussen') && (it.wo === 'beides' || it.wo === k || !it.wo) : (k === 'trail' || k === 'strasse') && (it.wo === 'alle' || it.wo === k || !it.wo));
  const startVon = (e) => String(e.start && e.start.length >= 16 ? e.start : e.date + 'T00:00').replace(' ', 'T').slice(0, 16);
  // km je Einheit; Rolle ohne Strecke: etwa 30 km/h aus der Zeit
  function kmVon(e, k) { const km = +e.dist_m > 0 ? +e.dist_m / 1000 : 0; if (km > 0) return { km, geschaetzt: false }; if (k === 'rolle') return { km: ((+e.moving_s || +e.dur_s || 0) / 3600) * 30, geschaetzt: true }; return { km: 0, geschaetzt: false }; }
  function materialStand(o) {
    const M = o.material || {}, items = (M.items || []).filter((it) => it && it.id && (it.art === 'rad' || it.art === 'schuh'));
    const zu = M.zu || {}, heute = o.heute;
    const out = items.map((it) => Object.assign({}, it, { km: +it.km0 || 0, kmRolle: 0, kmDraussen: 0, kmWachs: 0, geschaetzt: false, n: 0, letzte: null }));
    const BY = new Map(out.map((x) => [x.id, x]));
    const ohne = [], einheiten = [];
    (o.einheiten || []).forEach((e) => {
      if (!e || !e.date || e.is_parent || (heute && e.date > heute)) return;
      const k = matKat(e.type); if (!k) return;
      const art = k === 'rolle' || k === 'draussen' ? 'rad' : 'schuh';
      let it = null;
      const fest = zu[String(e.id)];
      if (fest === 'x') it = null;
      else if (fest && BY.has(fest) && BY.get(fest).art === art) it = BY.get(fest);
      else {
        const kand = out.filter((x) => x.art === art && !x.aus && passt(x, k) && (!x.seit || e.date >= x.seit));
        it = kand.sort((x, y) => (x.std ? 0 : 1) - (y.std ? 0 : 1) || String(y.seit || '').localeCompare(String(x.seit || '')))[0] || null;
      }
      const { km, geschaetzt } = kmVon(e, k);
      einheiten.push({ id: String(e.id), date: e.date, start: startVon(e), type: e.type, kat: k, art, km, geschaetzt, item: it ? it.id : null, fest: !!fest });
      if (!it) { if (km > 0) ohne.push(e.id); return; }
      if (it.seit && e.date < it.seit) return;
      it.km += km; it.n++; if (!it.letzte || e.date > it.letzte) it.letzte = e.date;
      if (geschaetzt) it.geschaetzt = true;
      if (k === 'rolle') it.kmRolle += km; else if (k === 'draussen') it.kmDraussen += km;
      if (it.art === 'rad' && (!it.wachs || startVon(e) >= it.wachs)) it.kmWachs += km;
    });
    out.forEach((it) => {
      it.km = Math.round(it.km); it.kmRolle = Math.round(it.kmRolle); it.kmDraussen = Math.round(it.kmDraussen); it.kmWachs = Math.round(it.kmWachs);
      const ziel = +it.ziel > 0 ? +it.ziel : it.art === 'rad' ? 300 : 700;
      it.zielKm = ziel;
      it.anteil = it.art === 'rad' ? it.kmWachs / ziel : it.km / ziel;
      it.faellig = !it.aus && (it.art === 'rad' ? it.anteil >= 1 : it.anteil >= 0.9);
    });
    return { items: out, einheiten: einheiten.sort((x, y) => (x.start < y.start ? 1 : -1)), ohne };
  }

  /* =====================================================================
     Vergleich „mit / ohne“ – Mittelwerte mit 95-%-Intervall (Welch)
     ===================================================================== */
  const T975 = [[1, 12.71], [2, 4.3], [3, 3.18], [4, 2.78], [5, 2.57], [6, 2.45], [7, 2.36], [8, 2.31], [9, 2.26], [10, 2.23], [12, 2.18], [15, 2.13], [20, 2.09], [25, 2.06], [30, 2.04], [40, 2.02], [60, 2.0], [120, 1.98], [1e9, 1.96]];
  function tQuantil(df) { if (!(df >= 1)) return 12.71; for (let i = 1; i < T975.length; i++) if (df <= T975[i][0]) { const [d0, t0] = T975[i - 1], [d1, t1] = T975[i]; return t0 + ((df - d0) * (t1 - t0)) / (d1 - d0); } return 1.96; }
  function vergleich(a, b) {
    if (!a || !b || a.length < 2 || b.length < 2) return null;
    const n1 = a.length, n2 = b.length, m1 = mittel(a), m2 = mittel(b), v1 = varianz(a), v2 = varianz(b);
    const se = Math.sqrt(v1 / n1 + v2 / n2), diff = m1 - m2;
    const df = se > 0 ? (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1)) : n1 + n2 - 2;
    const t = tQuantil(df), lo = diff - t * se, hi = diff + t * se;
    return { n1, n2, m1, m2, diff, lo, hi, klar: se > 0 && (lo > 0 || hi < 0) };
  }
  // tage: Tage mit Eintrag im Protokoll · hat(d): true / false / null (unbekannt) · wert(d): Messwert der Nacht danach bzw. des nächsten Morgens
  function mitOhne(o) {
    const A = [], B = [];
    (o.tage || []).forEach((d) => { const h = o.hat(d); if (h == null) return; const w = o.wert(d); if (w == null || !isFinite(w)) return; (h ? A : B).push(+w); });
    const min = o.min || 8;
    return { n1: A.length, n2: B.length, genug: A.length >= min && B.length >= min, v: vergleich(A, B) };
  }

  /* =====================================================================
     Wochenbilanz (Montag bis Sonntag)
     ===================================================================== */
  const KAT = [['lauf', /^(running|treadmill_running|trail_running|track_running|indoor_running|virtual_run|ultra_run|street_running)$/], ['rad', /(cycling|biking|virtual_ride|e_bike)/], ['schwimmen', /swimming/], ['kraft', /^(strength_training|hiit|crossfit)$/], ['mobil', /^(yoga|pilates|breathwork|meditation|flexibility_training|stretching|mobility)$/], ['gehen', /^(walking|casual_walking|speed_walking|hiking|indoor_walking)$/]];
  const katVon = (typ) => { for (const [k, re] of KAT) if (re.test(typ || '')) return k; return 'sonst'; };
  function wochenBilanz(o) {
    const m = o.montag, bis = o.bis || plus(m, 6), D = []; for (let i = 0; i < 7; i++) { const d = plus(m, i); if (d <= bis) D.push(d); }
    const imZeitraum = (d) => d >= m && d <= bis, vorWoche = (d) => d >= plus(m, -7) && d < m;
    // Einheiten von der Uhr
    const E = (o.einheiten || []).filter((e) => e && e.date && imZeitraum(e.date) && !e.is_parent && e.type !== 'transition_v2' && (+e.moving_s || +e.dur_s) >= 300);
    const je = {}; let min = 0;
    E.forEach((e) => { const k = katVon(e.type), x = Math.min(360, (+e.moving_s || +e.dur_s) / 60); je[k] = je[k] || { n: 0, min: 0, km: 0 }; je[k].n++; je[k].min += x; je[k].km += (+e.dist_m || 0) / 1000; min += x; });
    // App-Einträge (nur wenn die Uhr an dem Tag nichts Passendes hat)
    const uhrKraft = new Set(E.filter((e) => katVon(e.type) === 'kraft').map((e) => e.date)), uhrMobil = new Set(E.filter((e) => katVon(e.type) === 'mobil').map((e) => e.date));
    const gym = (o.gym || []).filter((e) => e && imZeitraum(e.d)), flow = (o.flow || []).filter((e) => e && imZeitraum(e.d));
    let app = 0, appMin = 0;
    gym.forEach((e) => { if (!uhrKraft.has(e.d)) { app++; appMin += +e.min || 0; } });
    flow.forEach((e) => { if (!uhrMobil.has(e.d)) { app++; appMin += +e.min || 0; } });
    const saetze = gym.reduce((x, e) => x + Object.values(e.s || {}).reduce((y, n) => y + (+n || 0), 0), 0);
    const beine = gym.reduce((x, e) => x + beinLast(e).saetze, 0);
    // Schlaf und Schritte (Uhr), sonst Schlaf aus dem Check-in
    const T = (o.tage || []).filter((r) => r && imZeitraum(r.date));
    const schlafUhr = T.map((r) => +r.sleep_s / 3600).filter((h) => h >= 3 && h <= 13);
    const ck = (o.checkins || []).filter((c) => c && imZeitraum(c.date)), ckVor = (o.checkins || []).filter((c) => c && vorWoche(c.date));
    const schlafCk = ck.map((c) => +c.schlaf_h).filter((h) => h >= 2 && h <= 14);
    const schlaf = schlafUhr.length ? schlafUhr : schlafCk;
    const schritte = T.map((r) => +r.steps).filter((s) => s > 0);
    const summe = (c) => ['schlaf', 'energie', 'muskeln', 'stress', 'stimmung'].reduce((s, k) => s + (+c[k] || 0), 0);
    // Protokoll
    const tb = (o.tagebuch || []).filter((r) => r && imZeitraum(r.date));
    // Ziel je Tag (mit Training mehr Wasser), sonst ein festes Ziel für alle Tage
    const wz = (d) => (o.wasserAm && +o.wasserAm[d]) || +o.wasserZiel || 0, pz = +o.proteinZiel || 0;
    // Plan
    let pg = 0, pe = 0; D.forEach((d) => { const p = o.plan && o.plan[d]; if (p) { pg += p[0]; pe += p[1]; } });
    return {
      montag: m, bis, tage: D.length, fertig: bis >= plus(m, 6),
      einheiten: E.length + app, minuten: Math.round(min + appMin), je, app,
      schlaf_h: schlaf.length ? +mittel(schlaf).toFixed(2) : null, schlaf_n: schlaf.length, schlaf_quelle: schlafUhr.length ? 'uhr' : schlafCk.length ? 'checkin' : null,
      schritte: schritte.length ? Math.round(mittel(schritte)) : null, schritte_n: schritte.length,
      checkins: ck.length, befinden: ck.length ? +mittel(ck.map(summe)).toFixed(1) : null, befinden_vor: ckVor.length ? +mittel(ckVor.map(summe)).toFixed(1) : null,
      gym: gym.length, saetze: Math.round(saetze), beine: Math.round(beine), flow: flow.length, flowMin: flow.reduce((x, e) => x + (+e.min || 0), 0),
      wasser_tage: o.wasserAm || +o.wasserZiel ? tb.filter((r) => wz(r.date) > 0 && +r.w >= wz(r.date)).length : null, protein_tage: pz ? tb.filter((r) => +r.p >= pz).length : null, protokoll_tage: tb.length,
      plan: pg ? [pg, pe] : null,
    };
  }
  // Text für die Mitteilung am Sonntagabend
  function wochenText(b) {
    const hm = (h) => Math.floor(h) + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');
    const teile = [];
    if (b.einheiten) teile.push(b.einheiten + (b.einheiten === 1 ? ' Einheit' : ' Einheiten') + (b.minuten >= 30 ? ' · ' + hm(b.minuten / 60) + ' h' : ''));
    if (b.plan) teile.push('Plan ' + b.plan[1] + '/' + b.plan[0]);
    if (b.schlaf_h) teile.push('Schlaf Ø ' + hm(b.schlaf_h) + ' h');
    if (b.schritte) teile.push('Ø ' + String(b.schritte).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' Schritte');
    if (b.befinden != null) teile.push('Check-in Ø ' + String(b.befinden).replace('.', ',') + '/25');
    if (!teile.length) return null;
    return { titel: 'Dein Wochenrückblick', text: teile.join(' · ') + ' – tippe für die Woche und was sich ändert.', url: '/#heute/woche' }; // Version 67: der Rückblick sagt, was sich ändert
  }

  /* =====================================================================
     VERSION 9 · Muster in deinen Daten („Was dich beeinflusst“)
     Lag-1: Was du an Tag d tust, gegen den Messwert der Nacht danach bzw. des nächsten Morgens (d + 1).
     Je Paar Welch-t-Test; über alle Paare Benjamini-Hochberg (falsche Funde ≤ 10 %), dazu eine Mindest-Effektgröße.
     ===================================================================== */
  function lnGamma(z) { // Lanczos
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
    z -= 1; let x = c[0]; for (let i = 1; i < 9; i++) x += c[i] / (z + i);
    const t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function betacf(a, b, x) { // Kettenbruch der unvollständigen Betafunktion (Numerical Recipes)
    const FP = 1e-300; let c = 1, d = 1 - ((a + b) * x) / (a + 1); if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m; let aa = (m * (b - m) * x) / ((a - 1 + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
      aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + 1 + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-14) break;
    }
    return h;
  }
  function ibeta(x, a, b) { // regularisierte unvollständige Betafunktion I_x(a, b)
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
  }
  const pWert = (t, df) => (isFinite(t) && df > 0 ? ibeta(df / (df + t * t), df / 2, 0.5) : 1); // zweiseitig
  function welch(a, b) {
    const n1 = a.length, n2 = b.length; if (n1 < 2 || n2 < 2) return null;
    const m1 = mittel(a), m2 = mittel(b), v1 = varianz(a), v2 = varianz(b), se2 = v1 / n1 + v2 / n2;
    if (!(se2 > 0)) return null;
    const t = (m1 - m2) / Math.sqrt(se2), df = se2 ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1));
    const sp = Math.sqrt(((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2)), J = 1 - 3 / (4 * (n1 + n2) - 9);
    return { n1, n2, m1, m2, diff: m1 - m2, t, df, p: pWert(t, df), g: sp > 0 ? ((m1 - m2) / sp) * J : 0 };
  }
  function bhQ(ps) { // Benjamini-Hochberg: q-Werte in der Reihenfolge der p-Werte
    const n = ps.length, idx = ps.map((p, i) => [p, i]).sort((x, y) => x[0] - y[0]), q = new Array(n);
    let min = 1; for (let k = n - 1; k >= 0; k--) { const [p, i] = idx[k]; min = Math.min(min, (p * n) / (k + 1)); q[i] = min; }
    return q;
  }
  // Messwerte am Morgen danach: [id, Name, Einheit, Nachkommastellen, Richtung (+1 = höher ist besser), Wörter höher/niedriger]
  const EINFLUSS_ZIELE = [
    ['hrv', 'deine HRV', 'ms', 0, 1, ['höher', 'niedriger']],
    ['rhr', 'dein Ruhepuls', 'bpm', 1, -1, ['höher', 'niedriger']],
    ['schlaf', 'deine Schlafdauer', 'h', 1, 1, ['länger', 'kürzer']],
    ['tief', 'dein Tiefschlaf', 'min', 0, 1, ['länger', 'kürzer']],
    ['score', 'dein Tune', '', 0, 1, ['höher', 'niedriger']],
    ['befinden', 'dein Befinden im Check-in', '/25', 1, 1, ['besser', 'schlechter']],
    ['stress', 'deine Entspannung im Check-in', '/5', 1, 1, ['höher', 'niedriger']],
    ['tagstress', 'dein Stress laut Uhr am nächsten Tag', '', 0, -1, ['höher', 'niedriger']],
  ];
  function einfluss(o) {
    const heute = o.heute, zurueck = o.tageZurueck || 120, min = o.min || 8, qMax = o.qMax == null ? 0.1 : o.qMax, gMin = o.gMin == null ? 0.35 : o.gMin;
    const E = new Map((o.erholung || []).filter((r) => r && r.date).map((r) => [r.date, r]));
    const C = new Map((o.checkins || []).filter((r) => r && r.date).map((r) => [r.date, r]));
    const T = new Map((o.tage || []).filter((r) => r && r.date).map((r) => [r.date, r]));
    const TB = new Map((o.tagebuch || []).filter((r) => r && r.date).map((r) => [r.date, r]));
    const ckSumme = (c) => ['schlaf', 'energie', 'muskeln', 'stress', 'stimmung'].reduce((s, k) => s + (+c[k] || 0), 0);
    const zielWert = {
      hrv: (d) => { const e = E.get(d); return e && +e.hrv > 0 ? +e.hrv : null; },
      rhr: (d) => { const e = E.get(d), c = C.get(d); return e && +e.rhr > 0 ? +e.rhr : c && +c.puls > 0 ? +c.puls : null; },
      schlaf: (d) => { const e = E.get(d), c = C.get(d); return e && e.schlaf_h != null ? +e.schlaf_h : c && +c.schlaf_h > 0 ? +c.schlaf_h : null; },
      tief: (d) => { const e = E.get(d); return e && e.tief_h != null && e.schlaf_h != null ? Math.round(+e.tief_h * 60) : null; },
      score: (d) => { const e = E.get(d); return e && e.score != null ? +e.score : null; },
      befinden: (d) => { const c = C.get(d); return c && c.schlaf ? ckSumme(c) : null; },
      stress: (d) => { const c = C.get(d); return c && +c.stress > 0 ? +c.stress : null; },
      tagstress: (d) => { const t = T.get(d); return t && +t.stress_avg > 0 ? +t.stress_avg : null; },
    };
    // Training je Tag aus den Einheiten der Uhr
    const trainMin = new Map(), hartMin = new Map();
    (o.einheiten || []).forEach((e) => {
      if (!e || !e.date || e.is_parent) return;
      const m = (+e.moving_s || +e.dur_s || 0) / 60; if (m < 5) return;
      trainMin.set(e.date, (trainMin.get(e.date) || 0) + Math.min(m, 360));
      hartMin.set(e.date, (hartMin.get(e.date) || 0) + ((+e.z4_s || 0) + (+e.z5_s || 0)) / 60);
    });
    const gymBeine = new Map(); (o.gym || []).forEach((g) => { if (g && g.d) gymBeine.set(g.d, (gymBeine.get(g.d) || 0) + beinLast(g).last); });
    const flowTage = new Set((o.flow || []).filter((f) => f && f.d).map((f) => f.d));
    const von = plus(heute, -zurueck), tage = []; for (let d = von; d < heute; d = plus(d, 1)) tage.push(d);
    const uhr = (min2) => uhrzeit(min2).replace(/^0/, '');
    const stopp = o.koffeinStopp != null ? o.koffeinStopp : null;
    const schritte = (d) => { const t = T.get(d); return t && +t.steps > 0 ? +t.steps : null; };
    const sMed = median(tage.map(schritte).filter((x) => x != null));
    const bett = (d) => { const e = E.get(plus(d, 1)); return e && e.start_h != null ? +e.start_h : null; };
    const bMed = median(tage.map(bett).filter((x) => x != null));
    const garminTag = (d) => T.has(d) || trainMin.has(d);
    const zielWasser = (d) => (o.wasserAm && +o.wasserAm[d]) || +o.wasserZiel || 0;
    // Einflussgrößen: true / false / null (unbekannt – zählt nicht)
    const F = [];
    if (stopp != null) F.push({ id: 'koffein_spaet', kurz: 'Koffein nach ' + uhr(stopp), gegen: 'Koffein nur bis ' + uhr(stopp), satz: 'Nach Tagen mit Koffein nach ' + uhr(stopp), hat: (d) => { const r = TB.get(d); return r ? (r.k || []).some((t) => minVon(t) > stopp) : null; } });
    F.push({ id: 'koffein_viel', kurz: '3 oder mehr Kaffee', gegen: 'Höchstens 2 Kaffee', satz: 'Nach Tagen mit 3 oder mehr Kaffee', hat: (d) => { const r = TB.get(d); return r ? (r.k || []).length >= 3 : null; } });
    F.push({ id: 'wasser', kurz: 'Trinkziel erreicht', satz: 'Nach Tagen mit erreichtem Trinkziel', hat: (d) => { const r = TB.get(d); return r && zielWasser(d) ? (+r.w || 0) >= zielWasser(d) : null; } });
    if (+o.proteinZiel > 0) F.push({ id: 'protein', kurz: 'Eiweißziel erreicht', satz: 'Nach Tagen mit erreichtem Eiweißziel', hat: (d) => { const r = TB.get(d); return r ? (+r.p || 0) >= +o.proteinZiel : null; } });
    (o.stack || []).forEach((it) => F.push({ id: 'stack:' + it.id, kurz: it.n, satz: 'Nach Tagen mit „' + it.n + '“', hat: (d) => { const r = TB.get(d); return r ? !!(r.s && +r.s[it.id]) : null; } }));
    F.push({ id: 'voll', kurz: 'Vollgepackter Tag', gegen: 'Ruhigerer Tag', satz: 'Nach vollgepackten Tagen', hat: (d) => { const r = TB.get(d); return r && +r.v >= 1 ? +r.v === 3 : null; } });
    if (sMed) F.push({ id: 'schritte', kurz: 'Mehr als ' + Math.round(sMed / 100) * 100 + ' Schritte', satz: 'An Tagen mit mehr als ' + Math.round(sMed / 100) * 100 + ' Schritten (dein Median)', hat: (d) => { const s2 = schritte(d); return s2 == null ? null : s2 > sMed; } });
    F.push({ id: 'hart', training: true, satz: 'Nach Tagen mit mindestens 15 harten Minuten (Pulszone 4–5)', hat: (d) => (garminTag(d) ? (hartMin.get(d) || 0) >= 15 : null) });
    F.push({ id: 'lang', training: true, satz: 'Nach Tagen mit 90 Minuten Training oder mehr', hat: (d) => (garminTag(d) ? (trainMin.get(d) || 0) >= 90 : null) });
    if (gymBeine.size) F.push({ id: 'beine', training: true, satz: 'Nach schwerem Beintraining im Gym', hat: (d) => (garminTag(d) || TB.has(d) ? (gymBeine.get(d) || 0) >= 8 : null) });
    if (flowTage.size) F.push({ id: 'flow', kurz: 'Pilates, Yoga oder Kurz-Routine', satz: 'Nach Tagen mit Pilates, Yoga oder einer Kurz-Routine', hat: (d) => (garminTag(d) || TB.has(d) ? flowTage.has(d) : null) });
    if (bMed != null) F.push({ id: 'spaet_bett', kurz: 'Nach ' + uhr(((bMed + 0.75) % 24) * 60) + ' ins Bett', gegen: 'Vor ' + uhr(((bMed + 0.75) % 24) * 60) + ' ins Bett', satz: 'Nach Abenden, an denen du später als ' + uhr(((bMed + 0.75) % 24) * 60) + ' ins Bett gingst,', hat: (d) => { const b = bett(d); return b == null ? null : b > bMed + 0.75; } });
    F.push({ id: 'stress_morgen', kurz: 'Gestresster Morgen', satz: 'Nach Tagen, an denen du morgens gestresst warst (Check-in 1–2),', hat: (d) => { const c = C.get(d); return c && +c.stress > 0 ? +c.stress <= 2 : null; } });
    // Version 10: Ursachen-Tags aus dem Check-in am Morgen danach („Was war gestern?“)
    const tagStart = (o.checkins || []).filter((c) => c && c.date && Array.isArray(c.tags)).map((c) => c.date).sort()[0] || null;
    if (tagStart) CK_TAGS.forEach(([id, name, gegen]) => F.push({ id: 'tag:' + id, kurz: name, gegen, satz: 'Nach Tagen mit „' + name + '“', hat: (d) => { const c = C.get(plus(d, 1)); if (!c || plus(d, 1) < tagStart) return null; return Array.isArray(c.tags) && c.tags.includes(id); } }));
    // Tests – Version 13: Training, volle Tage, späte Abende, Alkohol und Stress wirken oft erst zeitversetzt.
    // Für sie zusätzlich Lag 2 (der Morgen nach der zweiten Nacht) gegen HRV, Ruhepuls, Tune und Befinden.
    const LAG2 = new Set(['hart', 'lang', 'beine', 'voll', 'spaet_bett', 'tag:alkohol', 'tag:stress']), LAG2_ZIELE = new Set(['hrv', 'rhr', 'score', 'befinden']);
    const tests = [];
    F.forEach((f) => {
      EINFLUSS_ZIELE.forEach(([zid, name, einheit, dez, richtung, woerter]) => {
        if ((f.id === 'stress_morgen' || f.id === 'tag:stress') && zid === 'stress') return; // derselbe Fragebogen – zu eng verwandt
        [1, 2].forEach((lag) => {
          if (lag === 2 && !(LAG2.has(f.id) && LAG2_ZIELE.has(zid))) return;
          const A = [], B = [];
          tage.forEach((d) => { const h = f.hat(d); if (h == null) return; const w = zielWert[zid](plus(d, lag)); if (w == null || !isFinite(w)) return; (h ? A : B).push(w); });
          if (A.length < min || B.length < min) return;
          const r = welch(A, B); if (!r) return;
          tests.push(Object.assign(r, { faktor: f.id, satz: f.satz, kurz: f.kurz || null, gegen: f.gegen || null, training: !!f.training, ziel: zid, name, einheit, dez, richtung, woerter, lag }));
        });
      });
    });
    const q = bhQ(tests.map((t) => t.p)); // Benjamini-Hochberg über alle Vergleiche – auch die mit Lag 2
    tests.forEach((t, i) => { t.q = q[i]; t.pct = t.m2 ? (100 * t.diff) / Math.abs(t.m2) : null; t.gut = Math.sign(t.diff) * t.richtung > 0; });
    let funde = tests.filter((t) => t.q <= qMax && Math.abs(t.g) >= gMin).sort((x, y) => Math.abs(y.g) - Math.abs(x.g));
    // Wirkt etwas schon am ersten Morgen und noch am zweiten, zählt es einmal – mit dem Hinweis, dass es anhält
    funde.filter((t) => t.lag === 2).forEach((t) => { const eins = funde.find((x) => x.lag === 1 && x.faktor === t.faktor && x.ziel === t.ziel && Math.sign(x.diff) === Math.sign(t.diff)); if (eins) { eins.auch2 = true; t.weg = true; } });
    funde = funde.filter((t) => !t.weg);
    const mitDaten = tage.filter((d) => EINFLUSS_ZIELE.some(([zid]) => zielWert[zid](plus(d, 1)) != null)).length;
    return { tage: mitDaten, getestet: tests.length, funde, faktoren: F.map((f) => f.id) };
  }
  // Satz für einen Fund, z. B. „Nach Tagen mit Koffein nach 16:45 war am nächsten Morgen dein Tiefschlaf im Schnitt kürzer: 52 statt 61 min (−14 %).“
  function einflussText(f, nf) {
    const z = (x) => (nf ? nf(x, f.dez) : (+x).toFixed(f.dez));
    const u = f.einheit ? (f.einheit.charAt(0) === '/' ? f.einheit : ' ' + f.einheit) : '';
    const wort = f.diff > 0 ? f.woerter[0] : f.woerter[1], pct = f.pct == null ? '' : ' (' + (f.pct > 0 ? '+' : '−') + Math.abs(Math.round(f.pct)) + ' %)';
    return f.satz + (f.lag === 2 ? ' war zwei Nächte später ' : ' war am nächsten Morgen ') + f.name + ' im Schnitt ' + wort + ': ' + z(f.m1) + u + ' statt ' + z(f.m2) + u + pct + '.' + (f.auch2 ? ' Das hielt auch noch eine Nacht länger an.' : '');
  }

  /* =====================================================================
     Frühwarnung: Ruhepuls hoch, HRV tief, Atemfrequenz hoch – oft schon vor den ersten Beschwerden
     (Mishra et al. 2020, Quer et al. 2021, Miller et al. 2020). Krankheitsgefühl im Check-in zählt immer.
     ===================================================================== */
  function fruehwarnung(o) {
    const E = new Map((o.erholung || []).filter((r) => r && r.date).map((r) => [r.date, r]));
    const C = new Map((o.checkins || []).filter((r) => r && r.date).map((r) => [r.date, r]));
    const G = new Map((o.gefuehl || []).filter((r) => r && r.date).map((r) => [r.date, r]));
    function signale(d) {
      const e = E.get(d), c = C.get(d), s = [], w = {};
      if (e) {
        if (e.rhr != null && e.rhr_basis != null && (e.rhr - e.rhr_basis >= 5 || (e.z_rhr != null && e.z_rhr <= -1.5 && e.rhr - e.rhr_basis >= 3))) { s.push('puls'); w.puls = Math.round(e.rhr - e.rhr_basis); } // z_rhr: positiv = niedriger Puls
        if (e.z_hrv != null && e.z_hrv <= -1.5) { s.push('hrv'); w.hrv = e.hrv_delta_pct; }
        if (e.atem_delta != null && e.atem_delta >= 1) { s.push('atem'); w.atem = e.atem_delta; }
      } else {
        const g = G.get(d);
        if (g && g.puls != null && g.puls_basis != null && g.puls - g.puls_basis >= 5) { s.push('puls'); w.puls = Math.round(g.puls - g.puls_basis); }
      }
      if (c && c.krank) s.push('krank');
      return { s, w };
    }
    const koerper = (x) => x.s.filter((k) => k !== 'krank');
    function stufeAm(d) {
      const s0 = signale(d), s1 = signale(plus(d, -1)), s2 = signale(plus(d, -2)), k0 = koerper(s0), k1 = koerper(s1), k2 = koerper(s2);
      let stufe = null;
      if (s0.s.includes('krank') || k0.length >= 3 || (k0.length >= 2 && k1.length >= 2)) stufe = 'warnung';
      else if (k0.length >= 2 || k0.some((x) => k1.includes(x) && k2.includes(x))) stufe = 'achtung';
      return { stufe, signale: s0.s, werte: s0.w, datum: d };
    }
    const heute = o.heute, letzte = E.has(heute) || C.has(heute) || G.has(heute) ? heute : plus(heute, -1);
    const jetzt = stufeAm(letzte);
    const verlauf = {}; // Datum → 'warnung' | 'achtung' (für den Schutz der Wochenserie)
    for (let d = plus(heute, -(o.tageZurueck || 60)); d <= heute; d = plus(d, 1)) { const x = stufeAm(d); if (x.stufe) verlauf[d] = x.stufe; }
    return Object.assign(jetzt, { verlauf });
  }

  /* =====================================================================
     Social Jetlag: Schlafmitte an freien Tagen gegen Werktage (Wittmann et al. 2006)
     ===================================================================== */
  function socialJetlag(o) {
    const heute = o.heute, L = (o.erholung || []).filter((r) => r && r.date > plus(heute, -29) && r.date <= heute && r.start_h != null && r.ende_h != null);
    const mitte = (r) => (+r.start_h + +r.ende_h) / 2;
    const frei = L.filter((r) => wtag(r.date) >= 5), werk = L.filter((r) => wtag(r.date) <= 4); // aufgewacht am Samstag/Sonntag = Nacht nach Freitag/Samstag
    if (frei.length < 3 || werk.length < 6) return null;
    const sjl = median(frei.map(mitte)) - median(werk.map(mitte));
    const zuMin = (h) => Math.round((((h % 24) + 24) % 24) * 60);
    return { sjl_h: +sjl.toFixed(2), werkAuf: zuMin(median(werk.map((r) => +r.ende_h))), freiAuf: zuMin(median(frei.map((r) => +r.ende_h))), werkBett: zuMin(median(werk.map((r) => +r.start_h))), freiBett: zuMin(median(frei.map((r) => +r.start_h))), nFrei: frei.length, nWerk: werk.length };
  }

  /* =====================================================================
     Wichtiger Termin: 7-Tage-Fahrplan (Schlaf, Aufstehzeit, Training)
     Früher aufstehen in Schritten von 30 min pro Tag (Burgess et al. 2003); Schlaf und Regelmäßigkeit vor
     Prüfungen (Okano et al. 2019); kurz bewegen vorher (Chang et al. 2012); Training reduzieren (Bosquet et al. 2007).
     ===================================================================== */
  const TERMIN_ART = { pruefung: ['Prüfung', 120], praesentation: ['Präsentation', 120], tour: ['Bergtour', 90], wettkampf: ['Wettkampf', 150], reise: ['Reise', 90], sonst: ['Termin', 120] };
  const uhrK = (m) => uhrzeit(m).replace(/^0/, ''); // 6:30 statt 06:30
  function terminPlan(o) {
    const t = o.termin; if (!t || !/^\d{4}-\d\d-\d\d$/.test(t.d || '')) return null;
    const k = Math.round((ms(t.d) - ms(o.heute)) / DAY); if (k < 0 || k > 60) return null;
    const art = TERMIN_ART[t.art] ? t.art : 'sonst', [name, vorlauf] = TERMIN_ART[art];
    const aufMin = o.aufMin != null ? o.aufMin : 420, bedarf = o.bedarfMin || 480;
    const beginn = minVon(t.t), noetig = beginn != null ? beginn - vorlauf : null;
    // Früher aufstehen in Schritten (30 min pro Tag; wurde der Termin kurzfristig eingetragen, größere Schritte über die
    // verbleibenden Tage). Am Termintag zählt der Wecker. Die Schrittweite hängt am Eintragsdatum, damit der Plan stabil bleibt.
    const frueher = noetig != null ? Math.max(0, aufMin - noetig) : 0;
    const vorTage = /^\d{4}-\d\d-\d\d$/.test(t.e || '') ? Math.max(1, Math.round((ms(t.d) - ms(t.e)) / DAY)) : 7;
    const schrittMin = frueher > 20 ? Math.max(30, Math.ceil(frueher / Math.min(6, vorTage) / 5) * 5) : 0, schritte = schrittMin ? Math.ceil(frueher / schrittMin) : 0;
    const aufAm = (kk) => (!schritte || kk >= schritte ? aufMin : kk <= 0 ? noetig : Math.max(noetig, aufMin - schrittMin * (schritte - kk)));
    const aufHeute = aufAm(k), aufMorgen = k > 0 ? aufAm(k - 1) : aufMin;
    const bettHeute = ab(aufMorgen + 1440 - bedarf - 15, 15);
    const startIn = schritte ? k - schritte + 1 : null; // in wie vielen Tagen das frühere Aufstehen beginnt (0 = heute)
    const T = [];
    if (k > 7) return { k, art, name, schritte, schrittMin, noetig, aufMin, aufHeute, aufMorgen, bettHeute, tipps: [], phase: 'spaeter' };
    if (k >= 3) {
      const proTag = 'jeden Tag ' + schrittMin + ' Minuten früher aufstehen';
      T.push(['i-sun', schritte ? (startIn <= 0 ? proTag.charAt(0).toUpperCase() + proTag.slice(1) : 'Ab ' + (startIn === 1 ? 'morgen' : startIn === 2 ? 'übermorgen' : 'in ' + startIn + ' Tagen') + ' ' + proTag) + ' – am Termintag um ' + uhrK(noetig) + '. Morgens gleich ans Licht, abends früher dimmen.' + (schrittMin > 30 ? ' Große Schritte sind anstrengend – Licht direkt nach dem Aufstehen hilft am meisten.' : '') : 'Jeden Tag etwa zur gleichen Zeit aufstehen und ins Bett gehen – auch am Wochenende.']);
      T.push(['i-bolt', art === 'wettkampf' ? 'Das Training wird jetzt weniger – halte dich an deinen Plan, keine Extra-Einheiten.' : 'Bewegung wie gewohnt, aber nichts Neues oder Extremes.']);
      if (art === 'pruefung') T.push(['i-brain', 'Lernen in Blöcken mit Pausen – und nicht die Nächte durchmachen: Schlaf festigt, was du gelernt hast.']);
      if (art === 'praesentation') T.push(['i-brain', 'Einmal laut durchsprechen, am besten zur Uhrzeit des Termins.']);
      if (art === 'tour') T.push(['i-mountain', 'Ausrüstung prüfen und eingelaufene Schuhe nehmen; die letzte lange Tour spätestens 4–5 Tage vorher.']);
      if (art === 'reise') T.push(['i-sun', 'Bei Zeitverschiebung nach Osten: schon jetzt etwas früher ins Bett und morgens raus ins Licht.']);
    } else if (k === 2) {
      T.push(['i-bolt', 'Keine harten oder neuen Einheiten mehr – locker bewegen tut gut.']);
      T.push(['i-moon', 'Schlaf hat Vorrang: heute um ' + uhrK(bettHeute) + ' ins Bett' + (aufMorgen < aufMin ? ', morgen um ' + uhrK(aufMorgen) + ' aufstehen.' : '.')]);
    } else if (k === 1) {
      T.push(['i-walk', '20–30 Minuten locker bewegen, dann ausruhen.']);
      T.push(['i-list', art === 'tour' ? 'Rucksack packen, Wetter und Route prüfen, Essen und Getränke bereitlegen.' : art === 'wettkampf' ? 'Sachen packen (Packliste unter Renntag), Anreise planen.' : 'Unterlagen und Weg vorbereiten, damit morgen nichts hektisch wird.']);
      if (art === 'tour' || art === 'wettkampf') T.push(['i-food', 'Kohlenhydratreich essen und genug trinken.']);
      T.push(['i-moon', 'Um ' + uhrK(bettHeute) + ' ins Bett' + (aufMorgen < aufMin ? ' (Wecker ' + uhrK(aufMorgen) + ')' : '') + '. Schlecht schlafen in der letzten Nacht ist häufig und kein Grund zur Sorge – deshalb zählen die Nächte davor.']);
    } else {
      T.push(['i-coffee', 'Frühstück und Kaffee wie gewohnt – heute nichts Neues ausprobieren.']);
      if (art === 'pruefung' || art === 'praesentation') T.push(['i-walk', 'Wenn es passt: vorher 10–20 Minuten zügig gehen – das macht wach und konzentriert.']);
      if (art === 'tour') T.push(['i-drop', 'Früh los, regelmäßig essen und trinken, Pausen einplanen.']);
      if (art === 'wettkampf') T.push(['i-flag', 'Halte dich an deinen Plan aus Briefing und Race Card.']);
    }
    return { k, art, name, schritte, schrittMin, noetig, aufMin, aufHeute, aufMorgen, bettHeute, tipps: T, phase: k === 0 ? 'heute' : k <= 2 ? 'kurz' : 'vorher' };
  }

  /* =====================================================================
     Wetter für den Tag (Open-Meteo): Licht, Regen, Hitze, UV, Glätte
     ===================================================================== */
  function wetterTipps(w, o) {
    o = o || {};
    if (!w || !w.hourly || !Array.isArray(w.hourly.time)) return null;
    const heute = o.heute, H = w.hourly, idx = H.time.map((t, i) => [t, i]).filter(([t]) => String(t).slice(0, 10) === heute).map(([, i]) => i);
    if (!idx.length) return null;
    const std = (i) => +String(H.time[i]).slice(11, 13), wert = (k, i) => (H[k] && H[k][i] != null ? +H[k][i] : null);
    const temps = idx.map((i) => wert('temperature_2m', i)).filter((x) => x != null), gefuehlt = idx.map((i) => wert('apparent_temperature', i)).filter((x) => x != null);
    const tmax = temps.length ? Math.max(...temps) : null, tmin = temps.length ? Math.min(...temps) : null, gmax = gefuehlt.length ? Math.max(...gefuehlt) : tmax;
    const uv = Math.max(0, ...idx.map((i) => wert('uv_index', i) || 0));
    const aufStd = Math.floor((o.aufMin != null ? o.aufMin : 420) / 60);
    const morgen = idx.filter((i) => std(i) >= aufStd && std(i) <= aufStd + 2), wolken = mittel(morgen.map((i) => wert('cloud_cover', i)).filter((x) => x != null));
    const regenStd = idx.filter((i) => std(i) >= Math.max(7, aufStd) && std(i) <= 21 && (wert('precipitation_probability', i) || 0) >= 60).map(std);
    const chips = [], tipps = [];
    if (tmax != null) chips.push(['i-sun', Math.round(tmin) + '–' + Math.round(tmax) + ' °C']);
    if (regenStd.length) chips.push(['i-drop', 'Regen ab ' + regenStd[0] + ' Uhr']);
    if (uv >= 3) chips.push(['i-shield', 'UV ' + Math.round(uv)]);
    if (wolken != null) tipps.push(['i-sun', wolken < 50 ? 'Morgens sonnig – geh in der ersten Stunde nach dem Aufstehen 10 Minuten raus.' : 'Morgens bewölkt – draußen ist es trotzdem viel heller als drinnen: 10 Minuten raus lohnen sich.']);
    if (regenStd.length) tipps.push(['i-drop', regenStd[0] <= aufStd + 1 ? 'Regen am Morgen – statt Spaziergang eine Kurz-Routine drinnen und später kurz raus.' : 'Regen ab ' + regenStd[0] + ' Uhr – Spaziergang oder Training davor einplanen.']);
    const hitze = (gmax != null && gmax >= 27) || (tmax != null && tmax >= 25);
    if (hitze) tipps.push(['i-flame', 'Hitze (bis ' + Math.round(tmax) + ' °C): harte Einheiten in den Morgen oder Abend legen, mehr trinken, Tempo nach Gefühl und Puls statt nach Uhr.']);
    if (uv >= 6) tipps.push(['i-shield', 'UV-Index ' + Math.round(uv) + ': zwischen 11 und 16 Uhr Sonnenschutz, Kappe und Sonnenbrille.']);
    else if (uv >= 3) tipps.push(['i-shield', 'UV-Index ' + Math.round(uv) + ': mittags Sonnenschutz.']);
    if (tmin != null && tmin <= 1) tipps.push(['i-alert', 'Frost möglich – beim Laufen und Radfahren auf Glätte achten, drinnen aufwärmen.']);
    return { tmax, tmin, gmax, uv, wolken, regenAb: regenStd.length ? regenStd[0] : null, hitze, chips, tipps };
  }

  /* =====================================================================
     Fokus-Block: Länge nach Tagestyp (Pausen gegen Ermüdung: Albulescu et al. 2022)
     ===================================================================== */
  function fokusBlock(typ) {
    if (typ === 'fokus') return { arbeit: 50, pause: 10, runden: 2 };
    if (typ === 'schon') return { arbeit: 25, pause: 5, runden: 2 };
    return { arbeit: 25, pause: 5, runden: 3 };
  }

  /* =====================================================================
     Grundlagen-Trend: Effizienz (Tempo bzw. Watt pro Herzschlag) der letzten 6 Wochen gegen die 6 davor
     ===================================================================== */
  function efTrend(rows, heute, art) {
    const R = (rows || []).filter((r) => r && r.date && +r.ef > 0 && r.date <= heute);
    const A = R.filter((r) => r.date > plus(heute, -42)), B = R.filter((r) => r.date <= plus(heute, -42) && r.date > plus(heute, -84));
    if (A.length < 4 || B.length < 4) return null;
    const mA = median(A.map((r) => +r.ef)), mB = median(B.map((r) => +r.ef)), pct = mA / mB - 1;
    const out = { pct: +(100 * pct).toFixed(1), nA: A.length, nB: B.length };
    if (art === 'lauf') { const p = median(A.map((r) => +r.tempo_s).filter((x) => x > 0)); if (p) out.sek = Math.round(p * pct); } // bei gleichem Puls: heutiges Tempo gegen damals
    if (art === 'rad') { const np = median(B.map((r) => +r.np).filter((x) => x > 0)); if (np) out.watt = Math.round(np * pct); }
    return out;
  }

  /* =====================================================================
     VERSION 10 · Trends, Rückblicke, Top 3, Nachmittagstief, Wiedereinstieg und Mini-Experimente
     ===================================================================== */
  // Ursachen-Tags im Morgen-Check-in („Was war gestern?“): [Kennung, Name, gute Gegenrichtung für die Top 3 oder null]
  const CK_TAGS = [
    ['spaet_essen', 'Spät gegessen', 'Früh zu Abend gegessen'], ['bildschirm', 'Viel Bildschirm am Abend', 'Wenig Bildschirm am Abend'],
    ['alkohol', 'Alkohol', 'Kein Alkohol'], ['stress', 'Stressiger Tag', null], ['reise', 'Reisetag', null], ['spaet_sport', 'Spät trainiert', 'Nicht spät trainiert'],
    ['draussen', 'Viel draußen', null], ['gespraech', 'Gutes Gespräch', null], ['entspannt', 'Bewusst entspannt', null], ['unruhig', 'Unruhige Nacht (Lärm, Hitze)', null],
  ];
  // „Was bringt mir am meisten?“ – die stärksten guten Zusammenhänge aus einfluss(), je Gewohnheit einer.
  // Was schadet, zählt in seiner guten Gegenrichtung („Vor 23:30 ins Bett“); Training selbst ist keine Gewohnheit zum Weglassen.
  function top3(res, n) {
    if (!res || !Array.isArray(res.funde)) return [];
    const best = new Map();
    res.funde.forEach((f) => {
      if (f.training) return;
      const label = f.gut ? f.kurz : f.gegen; if (!label) return;
      const basis = f.gut ? f.m2 : f.m1, besser = f.gut ? f.m1 : f.m2;
      const pct = basis ? (100 * (besser - basis)) / Math.abs(basis) : null;
      const alt = best.get(f.faktor);
      if (!alt || Math.abs(f.g) > Math.abs(alt.g)) best.set(f.faktor, { faktor: f.faktor, label, ziel: f.ziel, name: f.name, einheit: f.einheit, dez: f.dez, g: f.g, pct, wert: besser, statt: basis });
    });
    return [...best.values()].sort((a, b) => Math.abs(b.g) - Math.abs(a.g)).slice(0, n || 3);
  }
  // Trend wie in Apple Health: die letzten 4 Wochen gegen die Monate davor (bis ein halbes Jahr zurück).
  // Ein Pfeil erscheint erst, wenn der Unterschied größer ist als das übliche Auf und Ab (¼ Standardabweichung) und mindestens 2 %.
  function trend(werte, heute, o) {
    o = o || {};
    const kurz = o.kurz || 28, lang = o.lang || 182;
    const V = (werte || []).filter((x) => x && x.date && x.date <= heute && x.v != null && isFinite(+x.v));
    const K = V.filter((x) => x.date > plus(heute, -kurz)).map((x) => +x.v), L = V.filter((x) => x.date > plus(heute, -lang) && x.date <= plus(heute, -kurz)).map((x) => +x.v);
    if (K.length < (o.minK || 10) || L.length < (o.minL || 30)) return null;
    const mK = mittel(K), mL = mittel(L), sd = L.length > 1 ? Math.sqrt(varianz(L)) : 0, diff = mK - mL, pct = mL ? (100 * diff) / Math.abs(mL) : 0;
    const richtung = Math.abs(diff) < Math.max(o.minAbs || 0, 0.25 * sd) || Math.abs(pct) < (o.minPct == null ? 2 : o.minPct) ? 0 : Math.sign(diff);
    return { kurz: mK, lang: mL, diff, pct, richtung, nK: K.length, nL: L.length };
  }
  // Zeitraum gegen den gleich langen davor (für den Rückblick über 30, 90 oder 365 Tage)
  function zeitraum(werte, heute, tage, o) {
    o = o || {};
    const V = (werte || []).filter((x) => x && x.date && x.date <= heute && x.v != null && isFinite(+x.v));
    const A = V.filter((x) => x.date > plus(heute, -tage)).map((x) => +x.v), B = V.filter((x) => x.date <= plus(heute, -tage) && x.date > plus(heute, -2 * tage)).map((x) => +x.v);
    const min = o.min || Math.max(3, Math.round(tage / 6));
    const a = A.length >= min ? mittel(A) : null, b = B.length >= min ? mittel(B) : null;
    if (a == null) return null;
    const out = { a, b, nA: A.length, nB: B.length, summeA: A.reduce((x, y) => x + y, 0), summeB: B.reduce((x, y) => x + y, 0) };
    if (b != null) {
      const sd = B.length > 1 ? Math.sqrt(varianz(B)) : 0;
      out.diff = a - b; out.pct = b ? (100 * (a - b)) / Math.abs(b) : 0;
      out.richtung = Math.abs(out.diff) < Math.max(o.minAbs || 0, 0.2 * sd) || Math.abs(out.pct) < (o.minPct == null ? 2 : o.minPct) ? 0 : Math.sign(out.diff);
    }
    return out;
  }
  // Wochen-Summen (Montag → Wert) aus Tageswerten
  function wochen(werte) {
    const W = new Map();
    (werte || []).forEach((x) => { if (!x || !x.date || x.v == null || !isFinite(+x.v)) return; const m = montag(x.date); W.set(m, (W.get(m) || 0) + +x.v); });
    return W;
  }
  // Rückblicke wie in Apple Fotos: besondere Momente der letzten Wochen, das Wichtigste zuerst.
  // o: { heute, einheiten: [{ date, min, km }], tagesform: [{ date, v }], schritte: [{ date, v }] }
  function momente(o) {
    const heute = o.heute, M2 = [], E = (o.einheiten || []).filter((e) => e && e.date && e.date <= heute);
    const mo = montag(heute), monat = heute.slice(0, 7);
    // 1. stärkste Woche bisher (Trainingsstunden), wenn sie 2–8 Wochen zurückliegt
    const W = wochen(E.map((e) => ({ date: e.date, v: e.min || 0 })));
    const voll = [...W.entries()].filter(([m]) => m < mo);
    if (voll.length >= 8) {
      const [bm, bv] = voll.reduce((x, y) => (y[1] > x[1] ? y : x));
      const vor = Math.round((Date.parse(mo) - Date.parse(bm)) / (7 * DAY));
      if (vor >= 2 && vor <= 8 && bv >= 120) M2.push({ id: 'staerkste:' + bm, prio: 3, titel: 'Vor ' + vor + ' Wochen hattest du deine bisher stärkste Woche', text: Math.floor(bv / 60) + ':' + String(Math.round(bv % 60)).padStart(2, '0') + ' h Training in der Woche ab ' + +bm.slice(8, 10) + '.' + +bm.slice(5, 7) + '.', icon: 'i-flame', farbe: 'orange' });
    }
    // 2. Einheiten in diesem Monat gegen den ganzen Vormonat – bei runden Zahlen
    const vm = (() => { const d = new Date(Date.parse(monat + '-01T00:00:00Z')); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); })();
    const nM = E.filter((e) => e.date.slice(0, 7) === monat).length, nV = E.filter((e) => e.date.slice(0, 7) === vm).length;
    if (nM >= 5 && nM % 5 === 0) M2.push({ id: 'monat:' + monat + ':' + nM, prio: nV && nM >= 2 * nV ? 4 : 2, titel: 'Deine ' + nM + '. Einheit in diesem Monat', text: nV ? (nM >= 2 * nV ? 'Doppelt so viele wie im ganzen Vormonat (' + nV + ').' : nM > nV ? 'Schon mehr als im ganzen Vormonat (' + nV + ').' : 'Im Vormonat waren es ' + nV + '.') : 'Stark – bleib dran.', icon: 'i-star', farbe: 'pink' });
    // 3. beste Erholungswoche der letzten 8 Wochen (Ø Tune), wenn es die letzte volle Woche war
    const TF = (o.tagesform || []).filter((x) => x && x.date && x.v != null);
    const wf = new Map(); TF.forEach((x) => { const m = montag(x.date); if (m >= plus(mo, -56) && m < mo) { const w = wf.get(m) || []; w.push(+x.v); wf.set(m, w); } });
    const wfS = [...wf.entries()].filter(([, v]) => v.length >= 5).map(([m, v]) => [m, mittel(v)]);
    if (wfS.length >= 4) { const [bm, bv] = wfS.reduce((x, y) => (y[1] > x[1] ? y : x)); if (bm === plus(mo, -7)) M2.push({ id: 'erholung:' + bm, prio: 3, titel: 'Letzte Woche war deine erholteste seit zwei Monaten', text: 'Tune im Schnitt ' + Math.round(bv) + ' – was hat dir gutgetan?', icon: 'i-moon', farbe: 'indigo' }); }
    // 4. Schritte: diese Woche schon mehr als in jeder der letzten 8 Wochen
    const SW = wochen(o.schritte || []), jetzt = SW.get(mo) || 0, frueher = [...SW.entries()].filter(([m]) => m < mo && m >= plus(mo, -56)).map(([, v]) => v);
    if (frueher.length >= 6 && jetzt > Math.max(...frueher) && jetzt >= 30000) M2.push({ id: 'schritte:' + mo, prio: 2, titel: 'So viele Schritte wie seit Wochen nicht', text: 'Diese Woche schon ' + String(Math.round(jetzt)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' – mehr als in jeder der letzten ' + frueher.length + ' Wochen.', icon: 'i-steps', farbe: 'green' });
    // 5. Monatsrückblick in der ersten Woche des neuen Monats
    if (+heute.slice(8, 10) <= 7 && E.some((e) => e.date.slice(0, 7) === vm)) M2.push({ id: 'story:' + vm, prio: 5, story: vm, titel: 'Dein ' + MONATE[+vm.slice(5, 7) - 1] + ' ist fertig', text: 'Ein ruhiger Rückblick auf deine Einheiten, Kraft, Erholung und Quests.', icon: 'i-karten', farbe: 'blue' });
    return M2.sort((a, b) => b.prio - a.prio);
  }
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  // Monats- oder Jahresbilanz für die Story. o: { von, bis, einheiten: [{ date, min, km, kat }], tagesform, schritte, hrv, rhr, quests, kraft: [{ name, vorher, nachher }] }
  function bilanz(o) {
    const imZeit = (x) => x && x.date >= o.von && x.date <= o.bis;
    const E = (o.einheiten || []).filter(imZeit), minS = E.reduce((s, e) => s + (+e.min || 0), 0), km = E.reduce((s, e) => s + (+e.km || 0), 0);
    const je = {}; E.forEach((e) => { je[e.kat] = (je[e.kat] || 0) + 1; });
    const W = wochen(E.map((e) => ({ date: e.date, v: e.min || 0 })));
    const top = [...W.entries()].reduce((x, y) => (!x || y[1] > x[1] ? y : x), null);
    const mitt = (L) => { const v = (L || []).filter(imZeit).map((x) => +x.v).filter(isFinite); return v.length ? mittel(v) : null; };
    const TF = (o.tagesform || []).filter(imZeit), wf = new Map(); TF.forEach((x) => { const m = montag(x.date); const w = wf.get(m) || []; w.push(+x.v); wf.set(m, w); });
    const erholt = [...wf.entries()].filter(([, v]) => v.length >= 4).map(([m, v]) => [m, mittel(v)]).reduce((x, y) => (!x || y[1] > x[1] ? y : x), null);
    const S = (o.schritte || []).filter(imZeit);
    return {
      einheiten: E.length, minuten: Math.round(minS), km: Math.round(km), je, staerksteWoche: top ? { montag: top[0], min: Math.round(top[1]) } : null,
      tagesform: mitt(o.tagesform), hrv: mitt(o.hrv), rhr: mitt(o.rhr), erholteWoche: erholt ? { montag: erholt[0], wert: Math.round(erholt[1]) } : null,
      schritte: S.length ? Math.round(S.reduce((s, x) => s + +x.v, 0)) : null, schritteTag: S.length ? Math.round(S.reduce((s, x) => s + +x.v, 0) / S.length) : null,
      quests: o.quests == null ? null : o.quests, kraft: (o.kraft || []).filter((k) => k && k.vorher > 0 && k.nachher > k.vorher * 1.01).sort((a, b) => b.nachher / b.vorher - a.nachher / a.vorher).slice(0, 3),
    };
  }
  // Nachmittagstief: Power-Nap oder kurzer Spaziergang? Kurze Nickerchen (10–20 min) machen am wachsten, ohne die Nacht
  // zu stören, wenn sie früh genug liegen (Brooks & Lack, Sleep 2006 · Milner & Cote, J Sleep Res 2009); sonst bringt
  // ein flotter Spaziergang von 10 Minuten mehr Energie als ein Snack (Thayer, J Pers Soc Psychol 1987).
  // o: { jetztMin, schlafH, bedarfH, schuld7H, bettMin, koffeinMin }
  function nachmittagstief(o) {
    const t = o.jetztMin; if (t == null || t < 12 * 60 + 30 || t > 18 * 60) return null;
    const bett = o.bettMin != null ? (o.bettMin < 12 * 60 ? o.bettMin + 1440 : o.bettMin) : 23 * 60;
    const fehlt = (o.bedarfH != null && o.schlafH != null ? o.bedarfH - o.schlafH : 0), schuld = o.schuld7H || 0;
    const napOk = t <= 15 * 60 + 30 && bett - (t + 20) >= 6.5 * 60; // spätestens 15:30 und gut 6½ Stunden vor dem Schlafen
    const muede = fehlt >= 0.75 || schuld >= 3;
    const kaffee = o.koffeinMin != null && t < o.koffeinMin;
    if (napOk && muede) return { art: 'nap', min: 20, grund: fehlt >= 0.75 ? 'Letzte Nacht fehlten dir etwa ' + Math.round(fehlt * 60) + ' Minuten Schlaf.' : 'In den letzten 7 Nächten fehlen dir zusammen etwa ' + Math.round(schuld) + ' Stunden Schlaf.', kaffee };
    return { art: 'gehen', min: 10, grund: !napOk ? (t > 15 * 60 + 30 ? 'Für ein Nickerchen ist es jetzt schon spät – es würde deinen Schlaf heute Nacht stören.' : 'Ein Nickerchen würde zu nah an deiner Schlafenszeit liegen.') : 'Du hast genug geschlafen – Bewegung und Tageslicht wecken jetzt besser als ein Nickerchen.', kaffee };
  }
  // Wiedereinstieg nach Krankheit in Stufen (in Anlehnung an Elliott et al., Br J Sports Med 2020, und den IOC-Konsens,
  // Schwellnus et al., Br J Sports Med 2022). Jede Stufe mindestens einen Tag, nur ohne Beschwerden weiter.
  const RUECKKEHR = [
    { name: 'Erholen', tage: 1, text: 'Spazierengehen und lockere Mobilität, höchstens 15–20 Minuten. Kein Training mit Puls.', max: 20, rpe: 2 },
    { name: 'Ganz locker', tage: 2, text: 'Bis 30 Minuten ganz locker – du kannst dich dabei mühelos unterhalten.', max: 30, rpe: 3 },
    { name: 'Locker und länger', tage: 2, text: 'Normale lockere Einheiten bis 60 Minuten, leichtes Krafttraining. Noch keine Intervalle.', max: 60, rpe: 4 },
    { name: 'Wieder etwas Tempo', tage: 2, text: 'Kurze zügige Abschnitte sind wieder drin – hart erst, wenn Ruhepuls und HRV zurück in deinem Normal sind.', max: 90, rpe: 6 },
  ];
  function rueckkehr(p, heute) { // p: { seit, art, gesund: Datum oder null, zurueck: Anzahl Stufen zurück }
    if (!p || !p.seit) return null;
    if (!p.gesund) return { phase: p.art === 'angeschlagen' ? 'angeschlagen' : 'pause', tage: Math.max(1, Math.round((Date.parse(heute) - Date.parse(p.seit)) / DAY) + 1) };
    const seit = Math.max(0, Math.round((Date.parse(heute) - Date.parse(p.gesund)) / DAY));
    let rest = seit, i = 0;
    while (i < RUECKKEHR.length && rest >= RUECKKEHR[i].tage) { rest -= RUECKKEHR[i].tage; i++; }
    i = Math.max(0, i - (+p.zurueck || 0));
    if (i >= RUECKKEHR.length) return { phase: 'fertig', stufe: RUECKKEHR.length, tage: seit };
    return Object.assign({ phase: 'rueckkehr', stufe: i, von: RUECKKEHR.length, tage: seit }, RUECKKEHR[i]);
  }
  // Mini-Experiment (N = 1): die Experiment-Tage gegen die 14 Tage davor – jeweils der Morgen danach.
  // Mit 7 Tagen ist das ein Hinweis, kein Beweis: „deutlich“ erst ab großer Effektstärke (Hedges g ≥ 0,8) und p < 0,1.
  function experimentVergleich(o) { // o: { start, tage: [Daten mit erledigt], erholung, checkins }
    if (!o || !o.start || !Array.isArray(o.tage) || !o.tage.length) return null;
    const E = new Map((o.erholung || []).filter((r) => r && r.date).map((r) => [r.date, r]));
    const C = new Map((o.checkins || []).filter((r) => r && r.date).map((r) => [r.date, r]));
    const ck = (c) => (c && c.schlaf ? ['schlaf', 'energie', 'muskeln', 'stress', 'stimmung'].reduce((s, k) => s + (+c[k] || 0), 0) : null);
    const ZIELE = [['schlaf', 'Schlafdauer', 'h', 1, 1, (d) => { const e = E.get(d); return e && e.schlaf_h != null ? +e.schlaf_h : null; }],
      ['hrv', 'HRV', 'ms', 0, 1, (d) => { const e = E.get(d); return e && +e.hrv > 0 ? +e.hrv : null; }],
      ['rhr', 'Ruhepuls', 'bpm', 1, -1, (d) => { const e = E.get(d); return e && +e.rhr > 0 ? +e.rhr : null; }],
      ['score', 'Tune', '', 0, 1, (d) => { const e = E.get(d); return e && e.score != null ? +e.score : null; }],
      ['befinden', 'Befinden im Check-in', '/25', 1, 1, (d) => ck(C.get(d))]];
    const vorher = []; for (let i = 1; i <= 14; i++) vorher.push(plus(o.start, -i));
    return ZIELE.map(([id, name, einheit, dez, richtung, wert]) => {
      const A = o.tage.map((d) => wert(plus(d, 1))).filter((x) => x != null), B = vorher.map((d) => wert(plus(d, 1))).filter((x) => x != null);
      if (A.length < 3 || B.length < 5) return { id, name, einheit, dez, richtung, nA: A.length, nB: B.length, zuWenig: true };
      const r = welch(A, B) || { m1: mittel(A), m2: mittel(B), diff: mittel(A) - mittel(B), g: 0, p: 1 };
      return { id, name, einheit, dez, richtung, nA: A.length, nB: B.length, m1: r.m1, m2: r.m2, diff: r.diff, g: r.g, p: r.p, gut: Math.sign(r.diff) * richtung > 0, deutlich: Math.abs(r.g) >= 0.8 && r.p < 0.1 };
    });
  }

  /* =====================================================================
     VERSION 13 · Belastung steuern: geplante Last je Einheit, Bein- gegen Kreislauf-Last, Formprognose,
     Überlastungs-Wächter und Glykogen im Rennen
     ===================================================================== */
  // Geschätzte Intensität (IF) einer geplanten Einheit je Sportart und Typ – daraus TSS = Stunden × IF² × 100 (Coggan)
  const PLAN_IF = {
    laufen: { locker: 0.68, steiger: 0.7, laufgehen: 0.55, fahrtspiel: 0.78, schwelle: 0.84, vo2: 0.84, renntempo: 0.82, lang: 0.7, koppel: 0.78, opener: 0.66, test: 0.92, regeneration: 0.6, lauf_abc: 0.68, progressiv: 0.77, huegel: 0.86, cruise: 0.84, tempowechsel: 0.82, lang_renn: 0.76, lang_progressiv: 0.74 },
    rad: { locker: 0.62, kadenz: 0.65, kadenz_q: 0.66, sweetspot: 0.8, schwelle: 0.83, vo2: 0.8, renntempo: 0.78, lang: 0.68, opener: 0.62, test: 0.88, regeneration: 0.55, tempo: 0.74, berg: 0.8, ueber_unter: 0.85, aero: 0.77, sprint: 0.72, lang_renn: 0.74, lang_berg: 0.71 },
    schwimmen: { technik: 0.65, locker: 0.65, css: 0.82, ausdauer: 0.72, lang: 0.7, sprint: 0.8, opener: 0.6, test: 0.85, zugkraft: 0.72, freiwasser: 0.7, beine: 0.62, pyramide: 0.82, rennsim: 0.8, tempowechsel: 0.78 }, // Version 24: neue Einheiten
  };
  // Welcher Teil der Last die Beine und den Stützapparat trifft: Laufen voll (Aufprall), Rad kaum, Schwimmen nicht
  const BEIN_ANTEIL = { laufen: 1, rad: 0.15, schwimmen: 0 };
  // o: { kraftZiel: 'kraft'|'aufbau'|'power'|'stabil', spez: true (lange Einheit mit Renntempo), beinAnteil: für Rennen mit mehreren Disziplinen }
  // Version 15 (eigene Einheiten): if = feste Intensität (locker/mittel/hart), tssH = Kraft-TSS pro Stunde
  function einheitLast(s, o) {
    o = o || {};
    if (!s || !(+s.min > 0)) return { tss: 0, bein: 0, kreis: 0, if: null };
    const h = +s.min / 60;
    if (s.sport === 'kraft') { // schweres Krafttraining belastet vor allem die Muskulatur – Beine je nach Workout
      const beine = { kraft_unten: 0.9, kraft_lauf: 0.9, kraft_ganz: 0.5, kraft_oben: 0.05, kraft_rumpf: 0.2, kraft_explosiv: 0.95, kraft_schwimm: 0.1, kraft_rad: 0.85, kraft_erhalt: 0.3 }[s.typ], f = { stabil: 0.3, power: 0.8 }[o.kraftZiel] || 1;
      const tss = o.tssH != null ? h * o.tssH : h * 45 * (o.kraftZiel === 'stabil' ? 0.5 : 1);
      return { tss: Math.round(tss), bein: Math.round(+s.min * (beine == null ? 0.5 : beine) * f), kreis: Math.round(tss * 0.5), if: null };
    }
    if (s.sport === 'mobil') return { tss: Math.round(h * 15), bein: 0, kreis: Math.round(h * 8), if: null };
    let IF = o.if != null ? o.if : s.typ === 'rennen' ? (h > 8 ? 0.7 : h > 4 ? 0.77 : h > 2 ? 0.84 : h > 1 ? 0.9 : 0.97) : ((PLAN_IF[s.sport] || {})[s.typ]) || 0.68;
    if (s.typ === 'lang' && o.spez) IF += 0.04;
    const tss = h * IF * IF * 100, anteil = o.beinAnteil != null ? o.beinAnteil : BEIN_ANTEIL[s.sport] != null ? BEIN_ANTEIL[s.sport] : 0.5;
    return { tss: Math.round(tss), bein: Math.round(tss * anteil), kreis: Math.round(tss), if: +IF.toFixed(2) };
  }

  // Bein- gegen Kreislauf-Last je Tag, akut (7 Tage) gegen chronisch (28 Tage), exponentiell gewichtet (Williams et al., Br J
  // Sports Med 2017). Bein: Lauf-TSS × 1, Rad-TSS × 0,15, Sonstiges × 0,5, harte Beinsätze im Gym × 4 (schwere Beintage
  // wirken 24–48 h nach, Doma et al., Sports Med 2017), Garmin-Kraft ohne Gym-Eintrag zur Hälfte. Kreislauf: TSS der
  // Ausdauer, Kraft zur Hälfte. Mit plan: geplante Tage nach heute (für die Prognose).
  const BEIN_SATZ = 4;
  function lastKanaele(o) {
    const heute = o.heute, tage = o.tage || 120, von = plus(heute, -(tage - 1));
    const B = new Map(), K = new Map(), gymTag = new Map(), add = (m, d, v) => { if (v > 0) m.set(d, (m.get(d) || 0) + v); };
    (o.gym || []).forEach((g) => { if (g && /^\d{4}-\d\d-\d\d$/.test(g.d || '') && g.d <= heute) gymTag.set(g.d, (gymTag.get(g.d) || 0) + beinLast(g).last); });
    (o.belastung || []).forEach((b) => {
      if (!b || !/^\d{4}-\d\d-\d\d$/.test(b.date || '') || b.date > heute || b.sport === 'wechsel') return;
      const t = +b.tss || 0; if (!(t > 0)) return;
      if (b.sport === 'kraft') { add(K, b.date, t * 0.5); if (!gymTag.has(b.date)) add(B, b.date, t * 0.5); return; }
      add(K, b.date, t);
      add(B, b.date, t * (b.bein_anteil != null ? +b.bein_anteil : b.sport === 'run' ? 1 : b.sport === 'bike' ? 0.15 : b.sport === 'swim' ? 0 : 0.5)); // Version 16: eigene Einheiten bringen ihren Anteil mit
    });
    gymTag.forEach((v, d) => add(B, d, v * BEIN_SATZ));
    let bis = heute;
    (o.plan || []).forEach((p) => { if (p && p.date > heute) { add(B, p.date, +p.bein || 0); add(K, p.date, +p.kreis || 0); if (p.date > bis) bis = p.date; } });
    let first = von; [B, K].forEach((m) => m.forEach((_, d) => { if (d < first) first = d; }));
    if (first < plus(von, -365)) first = plus(von, -365);
    const seed = (m) => { let s = 0; for (let i = 0; i < 28; i++) s += m.get(plus(first, i)) || 0; return s / 28; };
    let b7 = seed(B), b28 = b7, k7 = seed(K), k28 = k7;
    const l7 = 2 / 8, l28 = 2 / 29, rows = [];
    for (let d = first; d <= bis; d = plus(d, 1)) {
      const b = B.get(d) || 0, k = K.get(d) || 0;
      b7 += l7 * (b - b7); b28 += l28 * (b - b28); k7 += l7 * (k - k7); k28 += l28 * (k - k28);
      if (d >= von) rows.push({ date: d, bein: Math.round(b), kreis: Math.round(k), bein_acwr: b28 >= 4 ? +(b7 / b28).toFixed(2) : null, kreis_acwr: k28 >= 8 ? +(k7 / k28).toFixed(2) : null, geplant: d > heute });
    }
    const jetzt = rows.filter((r) => r.date <= heute).pop() || null;
    return { rows, jetzt, deutung: kanalDeutung(jetzt) };
  }
  function kanalDeutung(r) {
    if (!r || r.bein_acwr == null || r.kreis_acwr == null) return null;
    const b = r.bein_acwr, k = r.kreis_acwr, stufe = (x) => (x > 1.5 ? 'rot' : 'gelb');
    if (b > 1.3 && b - k >= 0.15) return { art: 'bein', stufe: stufe(b) };
    if (k > 1.3 && k - b >= 0.15) return { art: 'kreis', stufe: stufe(k) };
    if (b > 1.3 && k > 1.3) return { art: 'beide', stufe: stufe(Math.max(b, k)) };
    if (b < 0.8 && k < 0.8) return { art: 'frisch', stufe: 'blau' };
    return { art: 'ok', stufe: 'gruen' };
  }

  // Formprognose (Banister): Fitness (42 Tage) und Ermüdung (7 Tage) vom letzten bekannten Stand mit der geplanten
  // Tageslast weitergerechnet; Form eines Tages = Fitness − Ermüdung des Vortags – wie in der App sonst auch.
  function formPrognose(o) { // o: { start: { date, ctl, atl }, last: { 'YYYY-MM-DD': TSS }, bis }
    if (!o || !o.start || !/^\d{4}-\d\d-\d\d$/.test(o.start.date || '') || !(+o.start.ctl >= 0) || !(+o.start.atl >= 0)) return [];
    const kC = 1 - Math.exp(-1 / 42), kA = 1 - Math.exp(-1 / 7), L = o.last || {};
    let ctl = +o.start.ctl, atl = +o.start.atl;
    const out = [];
    for (let d = plus(o.start.date, 1); d <= o.bis; d = plus(d, 1)) {
      const tss = +L[d] || 0, tsb = ctl - atl;
      ctl += kC * (tss - ctl); atl += kA * (tss - atl);
      out.push({ date: d, tss: Math.round(tss), ctl: +ctl.toFixed(1), atl: +atl.toFixed(1), tsb: +tsb.toFixed(1) });
    }
    return out;
  }

  // Überlastungs-Wächter: Tune drei Tage in Folge gesunken (zusammen mindestens 10 Punkte, zuletzt unter deinem
  // Median der letzten 4 Wochen) – und gleichzeitig hohe Last: ACWR ab 1,2, Form unter −15 oder die letzten 7 Tage über
  // 1,2× deinem Wochenschnitt. Dann lieber jetzt einen Entlastungstag als später eine Woche
  // (Meeusen et al., Med Sci Sports Exerc 2013 · Plews et al., IJSPP 2012).
  function ueberlastung(o) {
    const heute = o.heute;
    const S = (o.erholung || []).filter((r) => r && /^\d{4}-\d\d-\d\d$/.test(r.date || '') && r.date <= heute && r.score != null && isFinite(+r.score)).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (S.length < 10) return null;
    const L = S.slice(-4);
    if (L[3].date < plus(heute, -1)) return null;
    for (let i = 1; i < 4; i++) if (L[i].date !== plus(L[i - 1].date, 1) || +L[i].score >= +L[i - 1].score) return null;
    const abfall = +L[0].score - +L[3].score;
    const med = median(S.filter((r) => r.date > plus(L[3].date, -29) && r.date < L[1].date).map((r) => +r.score));
    if (abfall < 10 || (med != null && +L[3].score >= med)) return null;
    const P = (o.pmc || []).filter((r) => r && r.date && r.date <= L[3].date), p = P[P.length - 1] || {};
    const summe = (n) => P.filter((r) => r.date > plus(L[3].date, -n)).reduce((x, r) => x + (+r.tss || 0), 0);
    const s7 = summe(7), s28 = summe(28);
    const hoch = (p.acwr != null && +p.acwr >= 1.2) || (p.tsb != null && +p.tsb <= -15) || (s28 >= 150 && s7 >= 1.2 * (s28 / 4));
    if (!hoch) return null;
    return { von: L[0].date, bis: L[3].date, werte: L.map((r) => Math.round(+r.score)), abfall: Math.round(abfall), median: med == null ? null : Math.round(med), acwr: p.acwr != null ? +p.acwr : null, tsb: p.tsb != null ? Math.round(+p.tsb) : null, s7: Math.round(s7), schnitt7: Math.round(s28 / 4) };
  }

  // Kohlenhydrat-Anteil am Energieumsatz nach Intensität (grob nach Romijn et al., Am J Physiol 1993 · van Loon et al., J Physiol 2001)
  const KH_ANTEIL = [[0.4, 0.3], [0.55, 0.42], [0.65, 0.52], [0.72, 0.58], [0.78, 0.64], [0.85, 0.72], [0.92, 0.8], [1.05, 0.9]];
  function khAnteil(intens) {
    const x = +intens || 0.6, P = KH_ANTEIL;
    if (x <= P[0][0]) return P[0][1];
    for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + ((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0])) * (P[i][1] - P[i - 1][1]);
    return P[P.length - 1][1];
  }
  // Glykogen im Rennen, Minute für Minute: Speicher (Muskel ≈ 7 g/kg nach Carb-Loading + Leber ≈ 90 g) minus verbrannte
  // Kohlenhydrate plus verwertete Aufnahme – höchstens ~90 g/h (Glukose + Fruktose; Jeukendrup, Sports Med 2014).
  // Eine grobe Schätzung zum Planen, keine Messung.
  // o: { abschnitte: [{ typ, sek, kcalH, intens }], aufnahme: [{ t: Minute ab Start, g }], raten: [{ von, bis, gh }], kg, speicherG, exoMax }
  function rennVerlauf(o) {
    const A = (o && o.abschnitte || []).filter((a) => a && +a.sek > 0), kg = +o.kg > 30 ? +o.kg : 75, exoMax = +o.exoMax > 0 ? +o.exoMax : 90;
    const start = +o.speicherG > 0 ? +o.speicherG : Math.round(kg * 7 + 90);
    const T = Math.max(1, Math.round(A.reduce((x, a) => x + +a.sek, 0) / 60));
    const ein = new Array(T + 1).fill(0);
    (o.aufnahme || []).forEach((x) => { if (x && +x.g > 0) ein[Math.max(0, Math.min(T, Math.round(+x.t)))] += +x.g; });
    (o.raten || []).forEach((r) => { if (r && +r.gh > 0) for (let m = Math.max(0, Math.round(r.von)); m < Math.min(T, Math.round(r.bis)); m++) ein[m] += +r.gh / 60; });
    // Unter einem Viertel des Speichers kann der Muskel ihn nicht mehr im selben Tempo nutzen: Der Körper weicht auf Fett
    // aus, das geplante Tempo ist dann kaum noch zu halten („Mann mit dem Hammer“). Ab dort zählt die Kurve langsamer.
    const knapp = start * 0.25;
    let glyk = start, gegessen = 0, verbraucht = 0, darm = 0, verwertet = 0, li = 0, ende = A.length ? A[0].sek / 60 : T, unter = null;
    const P = [];
    for (let m = 0; m <= T; m++) {
      while (li < A.length - 1 && m >= ende) { li++; ende += A[li].sek / 60; }
      const a = A[li] || { kcalH: 600, intens: 0.6 }, khH = (+a.kcalH * khAnteil(a.intens)) / 4.1;
      darm += ein[m]; gegessen += ein[m];
      const exo = Math.min(darm, exoMax / 60, khH / 60); darm -= exo; verwertet += exo;
      const bedarf = khH / 60 - exo, nutz = glyk < knapp ? bedarf * (0.35 + (0.65 * glyk) / knapp) : bedarf;
      glyk = Math.max(0, glyk - nutz); verbraucht += exo + nutz;
      if (unter == null && glyk < knapp) unter = m;
      P.push({ m, leg: li, glyk: Math.round(glyk), pct: Math.round((100 * glyk) / start), gegessen: Math.round(gegessen), verbraucht: Math.round(verbraucht), verwertet: Math.round(verwertet), khH: Math.round(khH) });
    }
    const tief = P.reduce((mn, x) => (x.glyk < mn.glyk ? x : mn), P[0]);
    return { start, T, punkte: P, tief, ende: P[P.length - 1], unter25: unter };
  }

  /* ---------- Version 16: Leistungsprognose zum Renntag (seit Version 56: mit Trainingsumfang, Kraft-Effekt und VO2max) ----------
     Wie viel FTP, Schwellentempo und CSS bis zum Rennen typischerweise wachsen – als Spanne, nicht als Versprechen.
     Je trainierter, desto kleiner der Zuwachs (Jones & Carter, Sports Med 2000; Bacon et al., PLoS One 2013; Laursen &
     Jenkins, Sports Med 2002; Wenger & Bell, Sports Med 1986). Der Zuwachs flacht ab: Anteil = 1 − e^(−Wochen/12), gerechnet
     vom Planstart bis zum Beginn des Taperings. Untere Grenze (mit treue): Zuwachs × Plan-Treue der letzten 4 Wochen (÷ 0,9, zwischen 0,3
     und 1); obere: fast alles klappt. Tempo-Werte (Sekunden je Strecke) werden um denselben Anteil schneller: Tempo ÷ (1 + Zuwachs).
     Seit Version 58 ruft der Plan ohne treue auf (die Spanne gilt, wenn du den Plan durchziehst) und rechnet „so wie zuletzt“ daneben.
     Version 56 – ein Leistungsbild:
       Umfang  Die Spannen gelten für den Umfang, der für dein Niveau typisch ist (PROG_TYP: Stunden pro Woche je Disziplin; mit nur
               einer Ausdauersportart × 1,4). Plant dein Plan mehr – etwa im Profi-Modus –, wächst der Zuwachs, mit abnehmendem
               Ertrag: Faktor = √(geplant ÷ max(typisch, zuletzt trainiert)), zwischen 0,5 und 1,5. Die Wurzel und die Grenze, weil
               mehr Training nicht beliebig mehr bringt – bei sehr viel kippt die Wirkung ins Gegenteil (Busso, Med Sci Sports
               Exerc 2003). Wer schon mehr trainiert als typisch, bekommt nur für das Mehr gegenüber seinem jetzigen Training mehr.
       Kraft   Der Kraft-Effekt seit dem letzten Test (Version 52) kommt dazu: × (1 + Effekt) – unten der mittlere (wie „Mit Kraft-Effekt“
               auf dem Rennen-Blatt), oben der große. So ist „am Renntag laut Plan“ nie langsamer als „Stand heute mit Kraft-Effekt“.
       VO2max  folgt der Schwelle so, wie die App sie schätzt (ACSM-Gleichungen): Rad 10,8 · W/kg + 7, Laufen 0,2 · m/min + 3,5
               (ml/kg/min). Derselbe Anteil mehr Sauerstoff an der Schwelle heißt dieselbe Schätzung mehr VO2max – mit Rad und
               Laufen der Mittelwert. Der Kraft-Effekt zählt hier nicht: Er spart Sauerstoff (Ökonomie), statt mehr aufzunehmen. */
  const PROG = {
    einsteiger: { ftp: [0.08, 0.18], lauf: [0.05, 0.12], css: [0.04, 0.10] },
    fortgeschritten: { ftp: [0.04, 0.09], lauf: [0.03, 0.07], css: [0.02, 0.06] },
    ambitioniert: { ftp: [0.015, 0.05], lauf: [0.01, 0.04], css: [0.01, 0.03] },
  };
  const PROG_TAU = 12;
  const PROG_TYP = { einsteiger: { ftp: 2.5, lauf: 2, css: 1 }, fortgeschritten: { ftp: 4, lauf: 3, css: 1.5 }, ambitioniert: { ftp: 6, lauf: 4, css: 2.5 } }; // h pro Woche
  const PROG_DOSIS = [0.5, 1.5];
  function dosisFaktor(d) { // d: { plan, ist, typ } in Stunden pro Woche → { f, basis ('typ' | 'ist'), bezug, plan, ist, typ }
    if (!d || !(+d.plan >= 0) || !(+d.typ > 0) || d.plan === null) return { f: 1, basis: null, bezug: null, plan: null, ist: null, typ: null };
    const ist = +d.ist > 0 ? +d.ist : 0, bezug = Math.max(+d.typ, ist);
    return { f: Math.max(PROG_DOSIS[0], Math.min(PROG_DOSIS[1], Math.sqrt(+d.plan / bezug))), basis: ist > +d.typ ? 'ist' : 'typ', bezug, plan: +d.plan, ist, typ: +d.typ };
  }
  const vo2Rad = (w, kg) => 10.8 * (w / kg) + 7; // ml/kg/min an der Schwelle (ACSM)
  const vo2Lauf = (pace) => 0.2 * (60000 / pace) + 3.5; // Tempo in s/km → m/min (ACSM)
  function leistungsPrognose(o) {
    // o: { niveau, start (Planstart), heute, ende (Beginn Tapering oder Renntag), treue (0–1 oder null),
    //      werte: { ftp|lauf|css: { jetzt, tempo, basis?, seit? } }, tests: { ftp|lauf|css: Datum },
    //      dosis?: { ftp|lauf|css: { plan, ist, typ } } (h/Woche), kraft?: { ftp|lauf: { lo, m, hi } } (Anteil), vo2?: { jetzt, kg } }
    if (!o || !/^\d{4}-\d\d-\d\d$/.test(o.start || '') || !/^\d{4}-\d\d-\d\d$/.test(o.ende || '') || !/^\d{4}-\d\d-\d\d$/.test(o.heute || '')) return null;
    const C = PROG[o.niveau] || PROG.fortgeschritten, f = (w) => 1 - Math.exp(-Math.max(0, w) / PROG_TAU);
    const wo = (a, b) => (Date.parse(b) - Date.parse(a)) / (7 * DAY);
    const T = Math.max(0, wo(o.start, o.ende)), e = Math.min(T, Math.max(0, wo(o.start, o.heute)));
    const q = o.treue == null || !isFinite(o.treue) ? 1 : Math.max(0.3, Math.min(1, o.treue / 0.9));
    const werte = {};
    Object.keys(o.werte || {}).forEach((k) => {
      const v = o.werte[k], cap = C[k]; if (!v || !cap || !(+v.jetzt > 0)) return;
      const an = (x, g) => (v.tempo ? x / (1 + g) : x * (1 + g)), besser = (a, b) => (v.tempo ? a < b : a > b);
      const D = dosisFaktor(o.dosis && o.dosis[k]), K = o.kraft && o.kraft[k] ? o.kraft[k] : null, kr = K ? [Math.max(0, +K.m || 0), Math.max(0, +K.hi || +K.m || 0)] : [0, 0]; // unten der mittlere Kraft-Effekt (wie die Zeile „Mit Kraft-Effekt“), oben der große
      const rest = Math.max(0, f(T) - f(e)), tr = [cap[0] * q * rest * D.f, cap[1] * rest * D.f];
      const g = [(1 + tr[0]) * (1 + kr[0]) - 1, (1 + tr[1]) * (1 + kr[1]) - 1];
      const r = { jetzt: +v.jetzt, tempo: !!v.tempo, training: tr, kraft: kr, dosis: D, gewinn: g, ziel: [an(+v.jetzt, g[0]), an(+v.jetzt, g[1])] };
      if (+v.basis > 0 && v.seit && v.seit >= o.start && v.seit <= o.heute) { // nach Planstart neu gemessen: im erwarteten Bereich?
        const ew = f(Math.min(T, wo(o.start, v.seit))), erw = [an(+v.basis, cap[0] * q * ew * D.f), an(+v.basis, cap[1] * ew * D.f)];
        r.stand = { basis: +v.basis, seit: v.seit, erw, lage: besser(+v.jetzt, erw[1]) ? 'drueber' : besser(erw[0], +v.jetzt) ? 'drunter' : 'im' };
      }
      const t = o.tests && o.tests[k];
      if (t && t > o.heute && t <= o.ende) { const ft = Math.max(0, f(Math.min(T, wo(o.start, t))) - f(e)); r.test = { datum: t, wert: [an(+v.jetzt, cap[0] * q * ft * D.f), an(+v.jetzt, cap[1] * ft * D.f)] }; }
      werte[k] = r;
    });
    let vo2 = null; // VO2max folgt dem Trainingsanteil der Schwellen – Rad über W/kg, Laufen über das Tempo
    const V = o.vo2 && +o.vo2.jetzt > 0 ? +o.vo2.jetzt : null, kg = o.vo2 && +o.vo2.kg > 30 ? +o.vo2.kg : null;
    if (V) {
      const rel = [[], []], aus = [];
      if (werte.ftp && kg) { aus.push('ftp'); [0, 1].forEach((j) => rel[j].push(vo2Rad(werte.ftp.jetzt * (1 + werte.ftp.training[j]), kg) / vo2Rad(werte.ftp.jetzt, kg) - 1)); }
      if (werte.lauf) { aus.push('lauf'); [0, 1].forEach((j) => rel[j].push(vo2Lauf(werte.lauf.jetzt / (1 + werte.lauf.training[j])) / vo2Lauf(werte.lauf.jetzt) - 1)); }
      if (aus.length) { const m = (L) => L.reduce((x, y) => x + y, 0) / L.length, g = [m(rel[0]), m(rel[1])]; vo2 = { jetzt: V, gewinn: g, ziel: [V * (1 + g[0]), V * (1 + g[1])], aus }; }
    }
    return { werte, vo2, wochen: T, vergangen: e, rest: Math.max(0, T - e), treue: o.treue == null ? null : o.treue, q };
  }
  /* Version 56: eine Deutung der Form (Fitness − Müdigkeit) für die ganze App – das Fitness-Konto einer Einheit und „Form am Renntag“ im Plan */
  function formWort(tsb) { // [Wort, Rat, kurzer Rat] – der kurze für Kacheln und Berichte (Form-Kachel, Wochenbericht)
    return tsb >= 15 ? ['sehr frisch', 'frisch genug für ein Rennen oder einen Test', 'gut für Rennen oder Test'] : tsb >= 5 ? ['frisch', 'ein guter Tag für eine harte Einheit', 'gut für eine harte Einheit']
      : tsb >= -10 ? ['ausgeglichen', 'normales Training geht', 'normales Training geht'] : tsb >= -25 ? ['hart trainiert', 'typisch im Aufbau – hart nur, wenn sich die Beine gut anfühlen', 'typisch im Aufbau'] : ['sehr müde', 'locker oder frei', 'locker oder frei'];
  }

  /* ---------- Version 52: Kraft-Effekt – was dein Krafttraining für Rad und Laufen erwarten lässt ----------
     Schweres Krafttraining verbessert die Ökonomie: beim Laufen im Mittel um etwa 4 % (Denadai et al., Sports Med 2017;
     2–8 % bei Blagrove et al., Sports Med 2018), beim Radfahren um knapp 5 % (Sunde et al., J Strength Cond Res 2010) –
     auch bei Triathleten (Millet et al., Med Sci Sports Exerc 2002; Luckin-Baldwin et al., Int J Sports Physiol Perform 2021)
     und noch nach 90 Minuten Belastung (Zanini et al., Med Sci Sports Exerc 2025). Die Studien trainierten zweimal pro
     Woche über 8 bis 26 Wochen; einmal pro Woche hält das Erreichte (Rønnestad et al., Eur J Appl Physiol 2010), acht
     Wochen ohne Kraft kosten es wieder (Rønnestad et al., Int J Sports Physiol Perform 2016).
     Das Modell verlangt beides – mehr Kraft und Regelmäßigkeit:
       Anteil einer Einheit  wirksame Bein-Sätze ÷ 4, höchstens 1. Schwer (bis 8 Wiederholungen mit Gewicht) zählt voll,
                             9–12 zu 0,7, 13–20 zu 0,4, mehr zu 0,2, ohne Gewicht 0,3; Sprünge zählen fürs Laufen voll
       Woche                 S = min(1, Summe der Anteile ÷ 2)
       Reiz                  R ← R + 0,12 · S · (1 − R) − 0,15 · max(0, 1 − 2 S) · R      (0 … 1; die laufende Woche baut nicht ab)
       Kraftzuwachs          x = Beinkraft-Index − 1: geschätztes Maximum gegen den eigenen Anker, Höchstwert aus 12 Wochen
       Effekt                Kappe · min(R, 1 − e^(−x ÷ 0,25))   Kappe: Laufen 6 %, Rad 4 % · Spanne × 0,5 bis × 1,5
     Mit 10 Wochen, zweimal pro Woche und 25 % mehr Kraft ergibt das 3,8 % (Laufen) – die Mitte der Studien.
     Eine Schätzung aus Gruppenmitteln, kein Messwert: Der nächste Leistungstest ersetzt sie (o.seit). */
  const KRAFT = { auf: 0.12, ab: 0.15, tau: 0.25, soll: 4, kappe: { rad: 0.04, lauf: 0.06 }, hoch: { rad: 0.06, lauf: 0.08 }, band: [0.5, 1.5], wochenMax: 104, zFenster: 12 };
  const kraftLast = (s) => (s.sprung ? 1 : !(+s.kg > 0) ? 0.3 : +s.wdh <= 8 ? 1 : +s.wdh <= 12 ? 0.7 : +s.wdh <= 20 ? 0.4 : 0.2);
  function kraftAnteil(saetze) { // saetze: [{ w: [Rad, Laufen] (wie stark die Übung die Beine trifft, 0–1), kg, wdh, sprung }] → Anteil der Einheit je Disziplin
    let rad = 0, lauf = 0, n = 0;
    (saetze || []).forEach((s) => {
      if (!s || !Array.isArray(s.w) || !(+s.wdh > 0)) return;
      const f = kraftLast(s); rad += f * (+s.w[0] || 0); lauf += f * (+s.w[1] || 0); n++;
    });
    return { n, satzRad: rad, satzLauf: lauf, rad: Math.min(1, rad / KRAFT.soll), lauf: Math.min(1, lauf / KRAFT.soll) };
  }
  function kraftEffekt(o) {
    // o: { wochen: [{ mo (Montag), rad, lauf (Summe der Anteile), idx (Beinkraft-Index oder null) }], heute, seit: { rad, lauf } (seit wann der Schwellenwert gilt) }
    const TAG = (x) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
    const null3 = () => ({ m: 0, lo: 0, hi: 0 });
    const leer = { n: 0, reiz: { rad: 0, lauf: 0 }, index: 1, zuwachs: 0, effekt: { rad: null3(), lauf: null3() }, seit: { rad: null3(), lauf: null3() }, woche: { rad: 0, lauf: 0 }, wochen: [], ruht: 0 };
    if (!o || !TAG(o.heute)) return leer;
    const mo0 = montag(o.heute), W = (o.wochen || []).filter((w) => w && TAG(w.mo) && w.mo <= mo0).sort((a, b) => (a.mo < b.mo ? -1 : 1));
    if (!W.length) return leer;
    const wo = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / (7 * DAY));
    let start = W[0].mo; if (wo(start, mo0) + 1 > KRAFT.wochenMax) start = plus(mo0, -7 * (KRAFT.wochenMax - 1));
    const n = wo(start, mo0) + 1, je = new Map(W.map((w) => [w.mo, w])), R = { rad: 0, lauf: 0 }, F = [], g = (x) => 1 - Math.exp(-Math.max(0, x) / KRAFT.tau);
    for (let i = 0; i < n; i++) {
      const mo = plus(start, 7 * i), w = je.get(mo) || {}, laufend = mo === mo0, idx = +w.idx > 0 ? +w.idx : null;
      ['rad', 'lauf'].forEach((d) => { const S = Math.min(1, Math.max(0, +w[d] || 0) / 2); R[d] = Math.max(0, Math.min(1, R[d] + KRAFT.auf * S * (1 - R[d]) - (laufend ? 0 : KRAFT.ab * Math.max(0, 1 - 2 * S) * R[d]))); });
      let z = 1; for (let j = Math.max(0, i - KRAFT.zFenster + 1); j < i; j++) if (F[j].idx != null) z = Math.max(z, F[j].idx);
      if (idx != null) z = Math.max(z, idx);
      F.push({ mo, rad: +w.rad || 0, lauf: +w.lauf || 0, idx, z, R: { rad: R.rad, lauf: R.lauf } });
    }
    const eff = (f, d) => { const m = KRAFT.kappe[d] * Math.min(f.R[d], g(f.z - 1)); return { m, lo: m * KRAFT.band[0], hi: Math.min(KRAFT.hoch[d], m * KRAFT.band[1]) }; };
    const jetzt = F[F.length - 1], out = { n: W.length, reiz: { rad: jetzt.R.rad, lauf: jetzt.R.lauf }, index: jetzt.z, zuwachs: jetzt.z - 1, effekt: { rad: eff(jetzt, 'rad'), lauf: eff(jetzt, 'lauf') }, seit: {}, woche: { rad: jetzt.rad, lauf: jetzt.lauf } };
    // In die Prognose gehört nur, was seit dem letzten Test dazukam – alles davor steckt schon im gemessenen Schwellenwert
    ['rad', 'lauf'].forEach((d) => {
      const t = o.seit && TAG(o.seit[d]) ? o.seit[d] : null, e1 = out.effekt[d];
      const k = t ? wo(start, montag(t)) - 1 : -1, e0 = k >= 0 ? eff(F[Math.min(k, F.length - 1)], d) : null3(); // Stand am Ende der Woche vor dem Test
      const m = Math.max(0, e1.m - e0.m);
      out.seit[d] = { m, lo: m * KRAFT.band[0], hi: Math.min(KRAFT.hoch[d], m * KRAFT.band[1]), davor: e0.m };
    });
    let ruht = 0; for (let i = F.length - 1; i >= 0 && !(F[i].rad > 0 || F[i].lauf > 0); i--) ruht++; // Wochen in Folge ohne wirksame Einheit (die laufende zählt mit)
    out.ruht = ruht;
    out.wochen = F.slice(-12).map((f) => ({ mo: f.mo, rad: f.rad, lauf: f.lauf, idx: f.idx, reiz: f.R }));
    return out;
  }

  /* =====================================================================
     VERSION 53 · „Warum diese Einheit“ und „Deine Entwicklung“
     Beides rein und ohne Seiteneffekte: plan.js liefert den Zusammenhang (Woche, Nachbartage, Rennen, Grenzen des Plans),
     rueckblick.js die Aufzeichnungen der Uhr. Hier entstehen nur Zahlen und Sätze – damit sie sich in Node prüfen lassen.
     ===================================================================== */
  // Was eine Einheit trainiert: [Name, ein Satz]
  const MARKER = {
    grundlage: ['Ausdauer', 'Mehr Mitochondrien und Kapillaren, mehr Blut pro Herzschlag – dein Motor arbeitet sparsamer.'],
    fett: ['Fettstoffwechsel', 'Bei gleichem Tempo kommt mehr Energie aus Fett – das schont die Kohlenhydrate für das Ende des Rennens.'],
    oekonomie: ['Ökonomie', 'Weniger Energie für dasselbe Tempo – durch Technik, Kraft und steifere Sehnen.'],
    schwelle: ['Schwelle', 'Das Tempo, das du lange halten kannst, steigt.'],
    vo2max: ['VO2max', 'Wie viel Sauerstoff du höchstens verarbeitest – die Größe deines Motors.'],
    renntempo: ['Renntempo', 'Beine und Kopf lernen das Tempo, das du im Rennen halten willst.'],
    haerte: ['Ermüdungsresistenz', 'Tempo und Technik halten, wenn die Speicher leerer werden – in langen Rennen die zweite Hälfte.'],
    stuetz: ['Sehnen & Knochen', 'Der Stützapparat gewöhnt sich an die Last – langsamer als Herz und Lunge.'],
    technik: ['Technik', 'Saubere Bewegung spart bei jedem Schritt, Tritt und Zug Energie.'],
    schnell: ['Schnelligkeit', 'Nerven und schnelle Muskelfasern werden geweckt – ohne Müdigkeit.'],
    kraft: ['Kraft', 'Mehr Kraft pro Schritt, Tritt und Zug – und belastbarere Sehnen.'],
    rumpf: ['Rumpf', 'Ein stabiler Rumpf überträgt die Kraft und hält die Position.'],
    beweglich: ['Beweglichkeit', 'Hüfte, Schultern und Rücken bleiben frei.'],
    erholung: ['Erholung', 'Bewegung ohne neuen Reiz – die Anpassung der harten Tage kann ankommen.'],
    wechsel: ['Wechsel', 'Vom Rad aufs Laufen: Die Beine stellen schneller um.'],
    verpflegung: ['Verpflegung', 'Der Darm gewöhnt sich an Kohlenhydrate unter Belastung.'],
    position: ['Aero-Position', 'Die Position halten, die dir die meisten Watt spart.'],
    freiwasser: ['Freiwasser', 'Orientieren, Wellen und Enge am Start – ohne Linie am Boden.'],
    frische: ['Frische', 'Wach und spritzig, ohne Müdigkeit – kurz vor dem Rennen.'],
    standort: ['Standort', 'Zeigt, was angekommen ist – und setzt neue Zielbereiche.'],
  };
  // Je Einheit: [Kern in einem Satz, Marker mit Stärke 1–3, wie sich die Länge begründet]
  const W_TYP = {
    laufen: {
      locker: ['Grundlage – Ausdauer aufbauen, ohne zu ermüden', 'grundlage:3 fett:2 stuetz:2', 'locker'],
      steiger: ['Grundlage mit Spritzigkeit', 'grundlage:2 schnell:2 oekonomie:1', 'locker'],
      laufgehen: ['Der sichere Einstieg ins Laufen', 'stuetz:3 grundlage:2', 'locker'],
      lauf_abc: ['Sparsamer laufen durch bessere Technik', 'oekonomie:3 technik:2 schnell:1', 'locker'],
      progressiv: ['Schneller werden auf müder werdenden Beinen', 'schwelle:2 haerte:2 grundlage:1', 'locker'],
      regeneration: ['Locker bewegen, damit die Anpassung ankommt', 'erholung:2 grundlage:1', 'regeneration'],
      fahrtspiel: ['Spielerisch schneller werden', 'grundlage:2 schwelle:1 schnell:1', 'qual'],
      schwelle: ['Die Schwelle heben – das Tempo, das du lange hältst', 'schwelle:3 haerte:1', 'qual'],
      cruise: ['Viel Zeit an der Schwelle bei wenig Ermüdung', 'schwelle:3 haerte:1', 'qual'],
      vo2: ['Den Motor vergrößern', 'vo2max:3 schwelle:1 oekonomie:1', 'qual'],
      huegel: ['Kraft und Motor – bei wenig Aufprall', 'vo2max:2 oekonomie:2 stuetz:1', 'qual'],
      renntempo: ['Renntempo verinnerlichen', 'renntempo:3 schwelle:1', 'qual'],
      tempowechsel: ['Renntempo halten und Laktat im Laufen abbauen', 'renntempo:2 schwelle:2', 'qual'],
      lang: ['Die lange Grundlage – Ausdauer für die zweite Rennhälfte', 'grundlage:3 fett:3 haerte:2 stuetz:2', 'lang'],
      lang_renn: ['Renntempo auf müden Beinen', 'haerte:3 renntempo:2 fett:2 verpflegung:2', 'lang'],
      lang_progressiv: ['Lange locker, am Ende schnell', 'haerte:3 grundlage:2 renntempo:1', 'lang'],
      koppel: ['Laufen nach dem Rad', 'wechsel:3 oekonomie:1 renntempo:1', 'koppel'],
      opener: ['Wach für das Rennen', 'frische:3 schnell:1', 'opener'],
      test: ['Standortbestimmung', 'standort:3', 'test'],
      rennen: ['Dafür hast du trainiert', '', 'rennen'],
    },
    rad: {
      locker: ['Grundlage mit wenig Belastung für Gelenke', 'grundlage:3 fett:2', 'locker'],
      kadenz: ['Ein runder, ökonomischer Tritt', 'technik:3 grundlage:2', 'locker'],
      kadenz_q: ['Ein runder, ökonomischer Tritt', 'technik:3 grundlage:2', 'locker'],
      tempo: ['Dauerleistung heben, ohne müde zu werden', 'schwelle:2 grundlage:2', 'locker'],
      regeneration: ['Locker bewegen, damit die Anpassung ankommt', 'erholung:2 grundlage:1', 'regeneration'],
      sweetspot: ['Viel Wirkung pro Stunde – die Schwelle heben', 'schwelle:3 haerte:1', 'qual'],
      schwelle: ['Die FTP heben', 'schwelle:3', 'qual'],
      vo2: ['Den Motor vergrößern', 'vo2max:3 schwelle:1', 'qual'],
      renntempo: ['Renntempo und Position', 'renntempo:3 position:2', 'qual'],
      berg: ['Kraft im Sattel', 'kraft:2 schwelle:2', 'qual'],
      ueber_unter: ['Laktat bei hoher Leistung abbauen', 'schwelle:3 vo2max:1', 'qual'],
      aero: ['Die Aero-Position halten', 'position:3 renntempo:2', 'qual'],
      sprint: ['Spitzenleistung wecken', 'schnell:3', 'qual'],
      lang: ['Die wichtigste Einheit für lange Rennen', 'grundlage:3 fett:3 haerte:2 verpflegung:2', 'lang'],
      lang_renn: ['Renntempo mitten in der langen Fahrt', 'renntempo:3 haerte:3 verpflegung:3 position:2', 'lang'],
      lang_berg: ['Lange Ausfahrt mit Kraft', 'grundlage:3 kraft:2 fett:2', 'lang'],
      opener: ['Die Beine wecken', 'frische:3 schnell:1', 'opener'],
      test: ['Standortbestimmung', 'standort:3', 'test'],
      rennen: ['Dafür hast du trainiert', '', 'rennen'],
    },
    schwimmen: {
      technik: ['Technik und Grundlage im Wasser', 'technik:3 grundlage:2', 'technik'],
      locker: ['Technik und Grundlage im Wasser', 'technik:3 grundlage:2', 'technik'],
      beine: ['Die Wasserlage halten', 'technik:2 grundlage:1', 'technik'],
      zugkraft: ['Mehr Vortrieb pro Zug', 'kraft:2 technik:2', 'technik'],
      ausdauer: ['Lange, gleichmäßige Strecken', 'grundlage:3 freiwasser:1', 'technik'],
      freiwasser: ['Gerade schwimmen im See', 'freiwasser:3 renntempo:1', 'technik'],
      lang: ['Ausdauer für die lange Schwimmstrecke', 'grundlage:3 technik:1', 'lang'],
      css: ['Das Schwellentempo im Wasser', 'schwelle:3 technik:1', 'qual'],
      pyramide: ['Das Schwellentempo im Wasser', 'schwelle:3 technik:1', 'qual'],
      tempowechsel: ['Nach dem Spurt wieder ins Tempo finden', 'schwelle:2 renntempo:1', 'qual'],
      sprint: ['Tempo und Zugkraft', 'schnell:2 vo2max:2', 'qual'],
      rennsim: ['Der Rennstart im Becken', 'renntempo:3 freiwasser:1', 'qual'],
      opener: ['Wassergefühl für das Rennen', 'frische:3', 'opener'],
      test: ['Standortbestimmung', 'standort:3', 'test'],
      rennen: ['Dafür hast du trainiert', '', 'rennen'],
    },
    kraft: {
      kraft_ganz: ['Kraft für Ökonomie und belastbare Sehnen', 'kraft:3 oekonomie:2 stuetz:2', 'kraft'],
      kraft_lauf: ['Kraft für Beine und Rumpf – ökonomischer laufen', 'kraft:3 oekonomie:2 stuetz:2', 'kraft'],
      kraft_unten: ['Kraft für Beine und Gesäß', 'kraft:3 oekonomie:2 stuetz:2', 'kraft'],
      kraft_rad: ['Kraft für Hüfte und Beine – Watt aufs Pedal', 'kraft:3 oekonomie:2', 'kraft'],
      kraft_oben: ['Kraft für Oberkörper und Haltung', 'kraft:3 rumpf:1', 'kraft'],
      kraft_schwimm: ['Zugkraft und gesunde Schultern', 'kraft:3 technik:1', 'kraft'],
      kraft_rumpf: ['Ein stabiler Rumpf für Position und Schritt', 'rumpf:3 stuetz:1', 'kraft'],
      kraft_explosiv: ['Schnellere Sehnen und Nerven', 'schnell:3 oekonomie:2 stuetz:2', 'kraft'],
      kraft_erhalt: ['Kraft halten, ohne müde zu werden', 'kraft:2 frische:1', 'kraft'],
    },
    mobil: {
      mobil_yoga: ['Hüfte und Rücken lösen', 'beweglich:3 erholung:1', 'mobil'],
      mobil_pilates: ['Rumpf und Haltung', 'rumpf:3 beweglich:1', 'mobil'],
      mobil_schulter: ['Schultern und Brust öffnen', 'beweglich:3 technik:1', 'mobil'],
      mobil_abend: ['Ruhig werden für den Schlaf', 'erholung:3 beweglich:1', 'mobil'],
      mobil_ruecken: ['Ein kräftiger, beweglicher Rücken', 'rumpf:2 beweglich:2', 'mobil'],
      mobil_balance: ['Gleichgewicht und starke Füße', 'stuetz:2 rumpf:1', 'mobil'],
    },
  };
  const SPORT_WORT = { laufen: ['Laufen', 'Lauf'], rad: ['Rad', 'Fahrt'], schwimmen: ['Schwimmen', 'Schwimmeinheit'], kraft: ['Kraft', 'Einheit'], mobil: ['Pilates & Yoga', 'Einheit'] };
  // Ab wann in einer lockeren oder langen Einheit was passiert – Richtwerte, keine harten Grenzen
  const DAUER_LEISTE = {
    laufen: { max: 180, p: [[30, 'Ausdauerreiz'], [60, 'mehr Energie aus Fett und Blut'], [90, 'Kohlenhydrate werden wichtig'], [150, 'viel Last für Sehnen und Knochen']] },
    rad: { max: 360, p: [[45, 'Ausdauerreiz'], [90, 'mehr Energie aus Fett und Blut'], [150, 'Kohlenhydrate werden wichtig'], [240, 'Sitzfleisch und Position']] },
    schwimmen: { max: 120, p: [[30, 'Technik bleibt sauber'], [60, 'Ausdauer'], [90, 'so lang wie die Rennstrecke']] },
  };
  const dTxt = (m) => { m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ' h' : m + ' min'; };
  function warumTyp(sport, typ) {
    const S = W_TYP[sport] || {}, t = S[typ] || (sport === 'kraft' ? S.kraft_ganz : sport === 'mobil' ? S.mobil_yoga : S.locker) || ['', '', 'locker'];
    const marker = String(t[1] || '').split(' ').filter(Boolean).map((x) => { const [id, n] = x.split(':'); return { id, stufe: +n || 1, name: MARKER[id][0], text: MARKER[id][1] }; });
    return { kern: t[0], marker, art: t[2], bekannt: !!S[typ] };
  }
  // Minuten harter Arbeit aus dem Hauptteil („4 × 4 min“, „2 × 20 min“, „25 min am Stück“) – oder null
  function hartMin(bau) {
    for (const z of bau || []) {
      const m = /(\d+)\s*×\s*(\d+(?:,\d+)?)\s*min\b/.exec(z); if (m) return Math.round(+m[1] * +m[2].replace(',', '.'));
      const s = /(\d+)\s*min am Stück/.exec(z); if (s) return +s[1];
    }
    return null;
  }
  /* Warum diese Länge. c: { sport, typ, min, art, woche: { sportMin, nSport, langMin }, grenzen: { minmin, sessmax, langCap, capGrund,
     qmin, koppelMin }, phase, leicht, taperIdx, niveau, laufSprung, laengster30, bau, verlauf, wunsch, rennName } */
  const ZEIT_WORT = { laufen: 'Laufzeit', rad: 'Radzeit', schwimmen: 'Schwimmzeit' }, EINZIG = { laufen: 'dein einziger Lauf', rad: 'deine einzige Fahrt', schwimmen: 'deine einzige Schwimmeinheit' };
  const klein1 = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  function warumDauer(c, T) {
    const g = c.grenzen || {}, W = c.woche || {}, sp = SPORT_WORT[c.sport] || ['Training', 'Einheit'], min = c.min, zeit = ZEIT_WORT[c.sport] || 'Trainingszeit';
    const out = { satz: '', kuerzer: '', laenger: '', quelle: [], fragen: { kuerzer: 'Warum nicht kürzer?', laenger: 'Warum nicht länger?' } };
    const L = DAUER_LEISTE[c.sport];
    if (L && ['locker', 'lang', 'regeneration', 'technik'].includes(T.art)) out.leiste = { max: Math.max(L.max, Math.ceil(min / 30) * 30), p: L.p, plan: min };
    if (c.wunsch && c.wunsch.min0 && c.wunsch.min0 !== min) out.vorab = 'Du hast die Länge auf ' + dTxt(min) + ' gestellt – im Plan stehen ' + dTxt(c.wunsch.min0) + '. Die Begründung unten gilt für die Länge aus dem Plan.';
    if (T.art === 'lang') {
      const pct = W.sportMin ? Math.round((100 * min) / W.sportMin) : null, cap = g.langCap;
      const grund = g.capGrund === 'wunsch' ? 'deine eigene Obergrenze aus dem Feinschliff' : g.capGrund === 'rennen' ? 'die Obergrenze für ' + (c.rennName || 'dein Rennen') + ' auf deinem Niveau' : 'die Obergrenze für dein Ziel auf deinem Niveau';
      const V = Array.isArray(c.verlauf) ? c.verlauf : [], k = V.findIndex((v) => v.ist), vorher = k > 0 ? V[k - 1].min : 0;
      out.satz = (pct ? 'Die lange Einheit bekommt ' + pct + ' % deiner ' + zeit + ' dieser Woche (' + dTxt(W.sportMin) + '). ' : '')
        + (c.leicht && cap ? 'In der Entlastungswoche liegt ihre Obergrenze bei 70 %: ' + dTxt(cap) + (g.langCap0 ? ' statt ' + dTxt(g.langCap0) : '') + '.' + (vorher && min >= vorher * 0.85 ? ' Entlastet wird vor allem der Rest der Woche – die lange Einheit bleibt ' + (min >= vorher ? 'so lang' : 'fast so lang') + ' wie letzte Woche.' : '')
          : c.phase === 'taper' && cap ? 'Im Tapering sinkt ihre Obergrenze auf ' + dTxt(cap) + ': Die Müdigkeit geht, die Fitness bleibt.'
          : cap && min >= cap - 5 ? 'Damit hat sie ' + grund + ' erreicht (' + dTxt(cap) + ').' : cap ? 'Sie wächst mit dem Wochenumfang – bis höchstens ' + dTxt(cap) + ', ' + grund + '.' : 'Sie wächst mit dem Wochenumfang.');
      out.fragen = { kuerzer: c.sport === 'laufen' && min > 50 ? 'Warum nicht 40 Minuten?' : c.sport === 'rad' && min > 75 ? 'Warum nicht eine Stunde?' : 'Warum nicht kürzer?', laenger: 'Warum nicht noch länger?' };
      if (c.sport === 'laufen') {
        out.kuerzer = 'Die Anpassungen, für die es die lange Einheit gibt, beginnen erst nach etwa einer Stunde: Mit der Zeit kommt mehr Energie aus Fett und dem Blut, die Speicher in den Muskeln leeren sich, und zusätzliche Muskelfasern springen ein, wenn die ersten müde werden. In 40 Minuten passiert davon wenig – das ist der Reiz der lockeren Läufe.';
        out.laenger = (c.laufSprung ? c.laufSprung.text + ' ' : c.laengster30 ? 'Sie bleibt höchstens 10 % über deinem längsten Lauf der letzten 30 Tage (' + dTxt(c.laengster30) + ') – darüber wurden Überlastungsverletzungen in einer großen Studie häufiger. ' : '')
          + 'Noch länger bringt kaum mehr Ausdauer, aber deutlich mehr Last für Schienbein und Sehnen – die passen sich langsamer an als Herz und Lunge.';
        out.quelle.push('Romijn et al., Am J Physiol 1993', 'Frandsen et al., Br J Sports Med 2025', 'Magnusson & Kjaer, J Physiol 2019');
      } else if (c.sport === 'rad') {
        out.kuerzer = 'Auf dem Rad kostet jede Minute weniger als beim Laufen – darum braucht der lange Reiz mehr Zeit: Erst nach eineinhalb bis zwei Stunden kommt deutlich mehr Energie aus Fett und dem Blut, und erst dann lässt sich die Verpflegung wie im Rennen üben.';
        out.laenger = 'Länger kostet vor allem Erholung: Nach sehr langen Fahrten fehlen die Frische und die Zeit für die übrigen Einheiten der Woche.';
        out.quelle.push('Romijn et al., Am J Physiol 1993', 'Jeukendrup, Sports Med 2014');
      } else {
        out.kuerzer = 'Erst auf längeren Strecken zeigt sich, ob die Technik auch müde sauber bleibt – genau das verlangt die Rennstrecke.';
        out.laenger = 'Länger als die Rennstrecke bringt im Wasser wenig zusätzlich; Qualität und Technik zählen mehr als Meter.';
      }
    } else if (T.art === 'qual') {
      const ein = Math.min(15, Math.round(min * 0.25)), aus = Math.min(10, Math.round(min * 0.15)), h = hartMin(c.bau), haupt = Math.max(0, min - ein - aus);
      const EA = { laufen: ['Einlaufen', 'Auslaufen'], rad: ['Einfahren', 'Ausfahren'], schwimmen: ['Einschwimmen', 'Ausschwimmen'] }[c.sport] || ['Aufwärmen', 'Ausklang'];
      out.teile = [{ t: EA[0], m: ein, art: 'ruhig' }, { t: 'Hauptteil' + (h && h < haupt ? ', davon etwa ' + h + ' min hart' : ''), m: haupt, art: 'hart' }, { t: EA[1], m: aus, art: 'ruhig' }];
      out.satz = 'Zusammen ' + dTxt(min) + ': Der Hauptteil ist der Reiz, ' + EA[0] + ' und ' + EA[1] + ' sind der Rahmen dafür.' + (h && h < haupt ? ' Hart sind etwa ' + h + ' min – dazwischen liegen Pausen, in denen du dich für den nächsten Abschnitt erholst.' : '');
      if (/vo2|huegel|sprint/.test(c.typ)) { out.laenger = 'Etwa 10 bis 20 Minuten im harten Bereich je Einheit gelten als wirksam. Mehr hartes Volumen kostet mehr Erholung, als es bringt – und die nächste lockere Einheit wäre nicht mehr locker.'; out.quelle.push('Buchheit & Laursen, Sports Med 2013'); }
      else if (/schwelle|cruise|sweetspot|ueber_unter|css|pyramide|tempowechsel/.test(c.typ)) { out.laenger = 'An der Schwelle sind 20 bis 40 Minuten ein großer Reiz bei überschaubarer Ermüdung. Kurze Pausen helfen, mehr Minuten im richtigen Tempo zu sammeln als am Stück.'; out.quelle.push('Daniels, Daniels’ Running Formula 2014', 'Seiler, IJSPP 2010'); }
      else { out.laenger = 'Die harte Zeit wächst von Woche zu Woche. So gewöhnst du dich an das Tempo, ohne dass jede Einheit ein Rennen wird.'; out.quelle.push('Seiler, IJSPP 2010'); }
      out.kuerzer = (g.qmin ? 'Unter ' + g.qmin + ' min wäre das Aufwärmen zu knapp' : 'Kürzer wäre das Aufwärmen zu knapp') + ' – harte Abschnitte brauchen warme Muskeln, sonst sinkt die Qualität und das Risiko steigt.';
      out.fragen.laenger = 'Warum nicht mehr harte Minuten?';
      if (c.naechste) out.weiter = 'Nächste Woche: ' + c.naechste;
    } else if (T.art === 'locker' || T.art === 'technik') {
      const n = W.nSport || 1, amMin = g.minmin && min <= g.minmin + 2, ausd = !!ZEIT_WORT[c.sport];
      if (!W.sportMin || !ausd) out.satz = 'Die Länge folgt deinem Wochenumfang.';
      else if (n === 1) out.satz = 'Diese Woche ist das ' + EINZIG[c.sport] + '. ' + (amMin ? 'Die ' + dTxt(min) + ' sind die kürzeste Länge, die der Plan auf deinem Niveau ansetzt – dein Umfang wächst erst nach und nach.' : 'Deine ganze ' + zeit + ' der Woche liegt in dieser Einheit; wächst der Umfang, kommt eine zweite dazu.');
      else out.satz = 'Diese Woche sind ' + dTxt(W.sportMin) + ' ' + sp[0] + ' geplant' + (W.langMin ? ': Die lange Einheit bekommt ' + dTxt(W.langMin) + ', der Rest verteilt sich auf ' + (n - 1) + (n - 1 === 1 ? ' weitere Einheit.' : ' weitere Einheiten.') : ', verteilt auf ' + n + ' Einheiten – lieber mehrere mittellange als eine lange und viele kurze.');
      out.kuerzer = g.minmin ? 'Unter ' + g.minmin + ' min streicht der Plan eine Einheit lieber ganz, statt sie zu kurz zu machen: Der Reiz wäre klein im Verhältnis zum Aufwand.' : '';
      if (T.art === 'technik') out.kuerzer = 'Technik lernt sich am besten frisch – darum steht sie am Anfang, danach folgen lockere Strecken. ' + (out.kuerzer || '');
      // Die naheliegende längere Variante: beim Laufen und Schwimmen eine Stunde, auf dem Rad zwei
      const ziel = c.sport === 'rad' ? 120 : 60, zielTxt = ziel === 60 ? 'eine Stunde' : 'zwei Stunden', Ziel = ziel === 60 ? 'Eine Stunde' : 'Zwei Stunden';
      const teile = [];
      if (ausd && min < ziel - 5) {
        out.fragen.laenger = 'Warum nicht ' + zielTxt + '?';
        if (c.sport === 'laufen' && c.sprung60) { teile.push(Ziel + ' wäre ' + klein1(c.sprung60.text)); out.quelle.push(c.sprung60.quelle); }
        if (g.sessmax && ziel > g.sessmax) teile.push(Ziel + ' wären auf deinem Niveau schon eine lange Einheit' + (W.langMin ? ' – und die hat die Woche schon (' + dTxt(W.langMin) + ').' : '.'));
        else if (W.langMin) teile.push('Die Woche hat schon ihre lange Einheit (' + dTxt(W.langMin) + '). Eine zweite bringt kaum mehr Ausdauer, kostet aber Erholung' + (c.sport === 'laufen' ? ' und belastet Schienbein und Sehnen.' : '.'));
      } else if (g.sessmax) teile.push('Länger als ' + dTxt(g.sessmax) + ' wäre auf deinem Niveau ' + (W.langMin ? 'eine zweite lange Einheit.' : 'schon eine lange Einheit.'));
      if (!teile.length) teile.push((n === 1 && ausd ? 'Mehr gibt dein Wochenumfang gerade nicht her. ' : '') + (c.sport === 'laufen' ? 'Beim Laufen wächst die Last für Schienbein und Sehnen mit jeder Minute – der Plan steigert lieber Woche für Woche, weil sie langsamer mitkommen als Herz und Lunge.'
        : W.hart && W.hart.length ? 'Die Zeit fehlt sonst in der Erholung – an lockeren Tagen zählt, dass du für die harten frisch bleibst.' : 'Der Umfang wächst gleichmäßig über die Wochen statt auf einmal.'));
      out.laenger = teile.join(' ');
      out.quelle.push('Seiler, IJSPP 2010');
    } else if (T.art === 'regeneration') {
      out.satz = 'Sehr locker: ' + dTxt(min) + ' bewegen, ohne neue Ermüdung zu setzen.';
      out.laenger = 'Länger würde aus der Erholung wieder Training machen. Ein freier Tag ist genauso gut.';
      out.quelle.push('Van Hooren & Peake, Sports Med 2018');
    } else if (T.art === 'koppel') {
      out.satz = 'Direkt nach dem Rad: ' + dTxt(min) + (g.koppelMin ? ' – für dein Rennen sind bis ' + g.koppelMin + ' min vorgesehen.' : '.');
      out.kuerzer = 'Die ersten 10 bis 15 Minuten sind die, auf die es ankommt: Dann stellen die Beine vom Treten aufs Laufen um.';
      out.laenger = 'Länger würde vor allem die Laufbelastung erhöhen – und die gehört in die Laufeinheiten der Woche.';
      out.quelle.push('Millet & Vleck, Br J Sports Med 2000');
    } else if (T.art === 'kraft') {
      out.satz = 'Kurz und schwer statt lang: wenige Grundübungen, 3–4 Sätze, lange Pausen' + (c.phase === 'taper' ? ' – im Tapering nur ein kurzer Anstoß.' : '.');
      out.laenger = 'Mehr Sätze bringen Ausdauersportlern kaum mehr Ökonomie, kosten aber Frische für die Ausdauereinheiten.';
      out.fragen.laenger = 'Warum nicht mehr Sätze?';
      out.quelle.push('Rønnestad & Mujika, Scand J Med Sci Sports 2014');
    } else if (T.art === 'mobil') {
      out.satz = '20 Minuten passen in jeden Tag – auch an harten Tagen, ohne zu ermüden.';
    } else if (T.art === 'opener') {
      out.satz = 'Kurz und locker mit ein paar schnellen Abschnitten: genug, um die Beine zu wecken, zu wenig, um müde zu machen.';
      out.laenger = 'Länger oder mit mehr schnellen Abschnitten würde sie müde machen. In den letzten Tagen vor dem Rennen zählt Frische – die Fitness ist schon da.';
      out.quelle.push('Mujika & Padilla, Med Sci Sports Exerc 2003');
    } else if (T.art === 'test') {
      out.satz = 'Das Protokoll ist fest, damit sich die Ergebnisse von Test zu Test vergleichen lassen.';
    } else if (T.art === 'rennen') out.satz = 'Die Dauer kommt aus deinem Rennrechner.';
    if (Array.isArray(c.verlauf) && c.verlauf.length > 1 && T.art === 'lang') out.verlauf = c.verlauf;
    return out;
  }
  /* Warum in dieser Woche. c.woche: { nr, N, phaseName, phaseText, leicht, min, vorMin, hart: [Titel], neu: [Titel], frei, streifen },
     c.nachbarn: { vor: { hart, lang, titel }, nach: { … } }, c.hart (0–2), c.lang */
  function warumWoche(c) {
    const W = c.woche || {}, N = c.nachbarn || {}, s = [];
    s.push('Woche ' + W.nr + ' von ' + W.N + ' · ' + W.phaseName + (W.leicht ? ' (Entlastung)' : '') + ': ' + (W.leicht ? 'etwa ein Drittel weniger, damit die Anpassung der letzten Wochen ankommt.' : W.phaseText));
    const f = [];
    const voll = W.vorLeicht && !W.leicht && W.vor2Min, ref = voll ? W.vor2Min : W.vorMin, refTxt = voll ? 'zur letzten vollen Woche' : 'zur Vorwoche';
    if (ref && W.min) { const d = Math.round((100 * (W.min - ref)) / ref); f.push(dTxt(W.min) + ' Training' + (Math.abs(d) >= 3 ? ' (' + (d > 0 ? '+' : '−') + Math.abs(d) + ' % ' + refTxt + ')' : voll ? ' wie in der letzten vollen Woche' : ' wie in der Vorwoche')); }
    else if (W.min) f.push(dTxt(W.min) + ' Training');
    if (W.hart && W.hart.length) f.push(W.hart.length + (W.hart.length === 1 ? ' harte Einheit' : ' harte Einheiten') + ' (' + W.hart.join(', ') + ')'); else f.push('keine harte Einheit');
    if (W.neu && W.neu.length) f.push('neu: ' + W.neu.join(', '));
    const fokus = 'Diese Woche: ' + f.join(' · ') + '.';
    let nb = '';
    const v = N.vor || {}, n = N.nach || {};
    if (c.typ === 'koppel') nb = 'Am selben Tag direkt nach dem Rad – genau wie im Rennen.';
    else if (c.hart === 2 || c.lang) nb = !v.hart && !n.hart ? 'Davor und danach steht nichts Hartes: harte Tage hart, lockere locker.' : v.hart ? 'Am Tag davor war schon ' + v.titel + ' – geh die ersten Minuten bewusst ruhig an.' : 'Am Tag danach steht ' + n.titel + ' – heute nicht überziehen.';
    else if (c.hart === 1) nb = v.hart || v.lang ? 'Am Tag nach ' + (v.lang ? 'der langen Einheit' : v.titel) + ': zügig, aber nicht hart – ein Reiz, der die Erholung kaum stört' + (n.hart ? ', damit du für ' + n.titel + ' frisch bist.' : '.') : n.hart || n.lang ? 'Am Tag vor ' + (n.lang ? 'der langen Einheit' : n.titel) + ': zügig, aber nicht hart, damit du dort frisch bist.' : '';
    else if (v.hart || v.lang) nb = 'Am Tag nach ' + (v.lang ? 'der langen Einheit' : v.titel) + ': locker, damit die Anpassung ankommt' + (n.hart ? ' und du für ' + n.titel + ' frisch bist.' : '.');
    else if (n.hart || n.lang) nb = 'Am Tag vor ' + (n.lang ? 'der langen Einheit' : n.titel) + ': locker, damit du dort frisch bist.';
    return { satz: s[0], fokus, nachbarn: nb, streifen: W.streifen || null };
  }
  /* Was es dir im Rennen bringt. c.rennen: { name, tage, legs: [{ typ, km, t }], key }, c.zielText (Zielbereich im Rennen) */
  const nfK = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); // 44000 → 44.000
  function warumRennen(c, T) {
    const R = c.rennen; if (!R) return c.zielSatz ? { satz: c.zielSatz } : null;
    const leg = (t) => (R.legs || []).find((l) => l.typ === t), lauf = leg('run'), rad = leg('bike'), swim = leg('swim');
    const km = (l) => (l ? String(l.km).replace('.', ',') + ' km' : ''), zeit = (l) => (l && l.t > 300 ? ' – geplant etwa ' + dTxt(l.t / 60) : '');
    const ids = new Set(T.marker.map((m) => m.id)), w = R.tage != null ? (R.tage === 0 ? 'heute' : 'in ' + R.tage + (R.tage === 1 ? ' Tag' : ' Tagen')) : '';
    const kopf = R.name + (w ? ' ' + w : '') + ': ';
    let t = '';
    if (c.sport === 'laufen' && c.typ === 'koppel' && rad) t = 'Im Rennen kommst du nach ' + km(rad) + ' vom Rad – die ersten Laufkilometer fühlen sich dann anders an. Hier übst du genau diesen Wechsel.';
    else if (c.sport === 'laufen' && lauf && (ids.has('haerte') || T.art === 'lang')) t = km(lauf) + ' Laufen' + (rad ? ' nach ' + km(rad) + ' Rad' : '') + zeit(lauf) + '. Ob du in der zweiten Hälfte dein Tempo hältst, entscheidet die Ermüdungsresistenz – genau die trainiert diese Einheit.';
    else if (c.sport === 'rad' && rad && (ids.has('renntempo') || ids.has('position') || T.art === 'lang')) t = km(rad) + ' Rad' + zeit(rad) + (c.zielText ? '. Dein Korridor im Rennen: ' + c.zielText : '') + '. ' + (ids.has('verpflegung') ? 'Leistung, Position und Verpflegung übst du hier zusammen.' : 'Hier lernst du, ihn gleichmäßig zu fahren.');
    else if (c.sport === 'schwimmen' && swim) t = km(swim) + ' Schwimmen' + zeit(swim) + '. ' + (ids.has('schwelle') || ids.has('renntempo') ? 'Dein Renntempo im Wasser liegt knapp über der CSS – hier wird es vertraut.' : 'Saubere Technik spart Kraft für Rad und Laufen.');
    else if (c.sport === 'laufen' && lauf && lauf.t > 1200 && (ids.has('oekonomie') || ids.has('technik'))) t = km(lauf) + ' Laufen' + zeit(lauf) + '. Das sind rund ' + nfK(Math.round((lauf.t / 60) * 165 / 1000) * 1000) + ' Schritte – was du pro Schritt sparst, zählt so oft.';
    else if (c.sport === 'rad' && rad && rad.t > 1800 && (ids.has('technik') || ids.has('oekonomie'))) t = km(rad) + ' Rad' + zeit(rad) + '. Bei 85 Umdrehungen pro Minute sind das rund ' + nfK(Math.round((rad.t / 60) * 85 / 1000) * 1000) + ' Kurbelumdrehungen – ein runder Tritt spart bei jeder ein wenig.';
    else if (c.sport === 'kraft') t = c.kraftSatz || 'Schwere Sätze machen dich ökonomischer – dieselben Watt und dasselbe Tempo kosten weniger.';
    else if (ids.has('renntempo') && c.zielText) t = 'Dein Renntempo: ' + c.zielText + '.';
    else if (ids.has('grundlage')) t = 'Lockere Einheiten sind der größte Teil der Vorbereitung – sie tragen die harten.';
    else if (ids.has('erholung') || ids.has('beweglich')) t = 'Erholung ist Teil des Trainings: Nur was ankommt, macht dich im Rennen schneller.';
    else t = 'Jede Woche dieser Phase baut darauf hin.';
    return { satz: kopf + t, quelle: ids.has('haerte') ? ['Maunder et al., Sports Med 2021'] : [] };
  }
  /* Alles zusammen: das „Warum diese Einheit“ einer geplanten Einheit. c: Zusammenhang aus plan.js (siehe oben) */
  function warumEinheit(c) {
    const T = warumTyp(c.sport, c.typ);
    const out = { kern: T.kern, marker: T.marker, art: T.art, wirkung: c.wirkung || '' };
    out.dauer = warumDauer(c, T);
    out.woche = c.woche ? warumWoche(c) : null;
    out.rennen = warumRennen(c, T);
    const q = new Set([].concat(c.quelle ? String(c.quelle).split(' · ') : [], out.dauer.quelle || [], (out.rennen && out.rennen.quelle) || []).filter(Boolean));
    out.quellen = [...q];
    return out;
  }

  /* ---------- Deine Entwicklung: wie sich dein Körper anpasst ----------
     Herzschläge pro Kilometer (lockere Läufe), Watt pro Herzschlag (lockere Fahrten), Schwimmtempo, Ruhepuls, HRV, VO2max,
     Entkopplung in langen Einheiten, Laufstil – jeweils als Monatsmedian und als Stand gegen vor 3, 6 und 12 Monaten. */
  const LAUF_TYP = /^(running|trail_running|track_running|street_running)$/, RAD_TYP = /^(cycling|road_biking|gravel_cycling|indoor_cycling|virtual_ride|mountain_biking)$/;
  function quantil(v, p) { const s = v.filter((x) => x != null && isFinite(x)).sort((a, b) => a - b); if (!s.length) return null; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); }
  function monateZurueck(d, n) { // dasselbe Tagesdatum n Monate früher (am Monatsende gekappt)
    let y = +d.slice(0, 4), m = +d.slice(5, 7) - n; const t = +d.slice(8, 10); while (m < 1) { m += 12; y--; }
    const max = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return y + '-' + String(m).padStart(2, '0') + '-' + String(Math.min(t, max)).padStart(2, '0');
  }
  function monatsReihe(punkte, heute, n) { // die letzten n Monate bis heute: Median, mittlere Hälfte, Anzahl
    const out = []; let y = +heute.slice(0, 4), m = +heute.slice(5, 7);
    for (let i = 0; i < n; i++) { out.unshift(y + '-' + String(m).padStart(2, '0')); m--; if (!m) { m = 12; y--; } }
    return out.map((mo) => { const v = punkte.filter((p) => p.date.slice(0, 7) === mo).map((p) => p.v); return { mo, n: v.length, v: v.length ? quantil(v, 0.5) : null, lo: v.length >= 3 ? quantil(v, 0.25) : null, hi: v.length >= 3 ? quantil(v, 0.75) : null }; });
  }
  function standVon(punkte, heute, o) { // der Stand jetzt: Median der letzten 42 Tage – sonst der letzten Werte aus 90 Tagen (dünn)
    const min = o.min || 3, A = punkte.filter((p) => p.date > plus(heute, -(o.tage || 42)));
    if (A.length >= min) return { v: quantil(A.map((p) => p.v), 0.5), n: A.length, von: A[0].date, bis: A[A.length - 1].date, duenn: false };
    const B = punkte.filter((p) => p.date > plus(heute, -(o.weit || 90))).slice(-min);
    if (B.length >= min) return { v: quantil(B.map((p) => p.v), 0.5), n: B.length, von: B[0].date, bis: B[B.length - 1].date, duenn: true };
    const C = punkte.filter((p) => p.date > plus(heute, -365)).slice(-min); // länger nichts: der letzte Stand – ohne Vergleich
    if (C.length >= min) return { v: quantil(C.map((p) => p.v), 0.5), n: C.length, von: C[0].date, bis: C[C.length - 1].date, duenn: true, alt: true };
    return null;
  }
  function damalsVon(punkte, ref, o) { // Median im Fenster ±21 Tage um das Datum vor n Monaten
    const w = o.fenster || 21, A = punkte.filter((p) => p.date > plus(ref, -w) && p.date <= plus(ref, w));
    return A.length >= (o.minDamals || o.min || 3) ? { v: quantil(A.map((p) => p.v), 0.5), n: A.length, von: A[0].date, bis: A[A.length - 1].date } : null;
  }
  // def: { id, gut: +1 höher besser / −1 niedriger besser, abs, pct (kleinere Unterschiede gelten als stabil), min, tage }
  function metrik(punkte, heute, def) {
    const P = (punkte || []).filter((p) => p && p.date && p.date <= heute && p.v != null && isFinite(p.v)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    if (P.length < (def.minGesamt || 4)) return null;
    const jetzt = standVon(P, heute, def), M = monatsReihe(P, heute, 13), vergleich = {};
    if (jetzt && !jetzt.alt) [3, 6, 12].forEach((n) => {
      const d = damalsVon(P, monateZurueck(heute, n), def); if (!d) return;
      const diff = jetzt.v - d.v, pct = d.v ? (100 * diff) / Math.abs(d.v) : 0;
      const klein = (def.abs != null && Math.abs(diff) < def.abs) || (def.pct != null && Math.abs(pct) < def.pct);
      vergleich[n] = { v: d.v, n: d.n, von: d.von, bis: d.bis, diff, pct, richtung: klein ? 0 : Math.sign(diff) * def.gut };
    });
    const mv = M.filter((x) => x.v != null && x.n >= (def.minMonat || 2)).map((x) => x.v);
    return { id: def.id, gut: def.gut, punkte: P, monate: M, jetzt, vergleich, spanne: mv.length ? [Math.min(...mv), Math.max(...mv)] : null };
  }
  const zoneHart = (e) => { const z = [1, 2, 3, 4, 5].map((i) => +e['z' + i + '_s'] || 0), s = z.reduce((x, y) => x + y, 0); return s > 0 ? (z[3] + z[4]) / s : null; }; // Anteil über etwa 80 % HFmax
  function laufPunkte(E, a) { // lockere Läufe ab 3 km und 20 min, steigungsbereinigt: Herzschläge pro Kilometer = Puls × Minuten pro km
    const max = +a.hf_max || 190, oben = +a.vt1_hf > 0 ? +a.vt1_hf + 5 : Math.round(max * 0.82), unten = Math.round(max * 0.55);
    return (E || []).map((e) => {
      if (!e || e.is_parent || e.laufband || !LAUF_TYP.test(e.type || '') || !(+e.dist_m >= 3000)) return null; // Version 61: Laufband nicht mit draußen vergleichen (kein Fahrtwind, Tempo vom Display)
      const sek = +e.moving_s || +e.dur_s, hf = +e.avg_hr, v = +e.gap_speed > 0 ? +e.gap_speed : +e.speed;
      if (!(sek >= 1200 && sek <= 4 * 3600) || !(hf >= unten && hf <= oben) || !(v >= 1.8 && v <= 6)) return null;
      const zh = zoneHart(e); if (zh != null && zh > 0.2) return null; // Intervalle und Tempoläufe: nicht vergleichbar
      const bpk = (hf * 1000) / (60 * v); if (!(bpk > 300 && bpk < 1500)) return null;
      return { date: e.date, id: e.id, v: bpk, hf, tempo: 1000 / v, km: +e.dist_m / 1000, kad: +e.run_cad > 0 ? +e.run_cad : null, gct: +e.gct_ms > 0 ? +e.gct_ms : null };
    }).filter(Boolean);
  }
  function radPunkte(E, a) { // lockere Fahrten ab 30 min mit Leistung: Watt pro Herzschlag (NP ÷ Puls)
    const max = +a.hf_max || 190, oben = Math.round(max * 0.85), unten = Math.max(90, Math.round(max * 0.5));
    return (E || []).map((e) => {
      if (!e || e.is_parent || !RAD_TYP.test(e.type || '') || !(+e.np_w > 0)) return null;
      const sek = +e.moving_s || +e.dur_s, hf = +e.avg_hr;
      if (!(sek >= 1800) || !(hf >= unten && hf <= oben) || +e.garmin_if > 0.85) return null;
      const zh = zoneHart(e); if (zh != null && zh > 0.2) return null;
      const ef = +e.np_w / hf; if (!(ef > 0.4 && ef < 5)) return null;
      return { date: e.date, id: e.id, v: ef, hf, np: +e.np_w, min: sek / 60 };
    }).filter(Boolean);
  }
  function schwimmPunkte(E) { // Becken ab 400 m: Zeit pro 100 m, Züge pro 25 m – nur die übliche Beckenlänge
    const P = (E || []).filter((e) => e && e.type === 'lap_swimming' && +e.dist_m >= 400 && (+e.moving_s || +e.dur_s) > 0);
    const bm = (e) => { const x = +e.pool_m; return x > 200 ? x / 100 : x; }; // Garmin liefert die Beckenlänge in Zentimetern
    const z = {}; P.forEach((e) => { if (bm(e) > 0) z[bm(e)] = (z[bm(e)] || 0) + 1; });
    const bahn = +Object.keys(z).sort((a, b) => z[b] - z[a])[0] || 25;
    return P.filter((e) => !(bm(e) > 0) || bm(e) === bahn).map((e) => {
      const t100 = (+e.moving_s || +e.dur_s) / (+e.dist_m / 100); if (!(t100 > 50 && t100 < 240)) return null;
      const zl = +e.zuege_laenge > 0 ? (+e.zuege_laenge * 25) / bahn : null;
      return { date: e.date, id: e.id, v: t100, zuege: zl && zl > 5 && zl < 60 ? zl : null, m: +e.dist_m, bahn };
    }).filter(Boolean);
  }
  function entkopplungPunkte(S, E) { // lange, gleichmäßige Einheiten: Tempo bzw. Watt pro Herzschlag, zweite gegen erste Hälfte (ohne die ersten 10 min)
    const by = new Map((E || []).map((e) => [String(e.id), e])), out = [];
    Object.keys(S || {}).forEach((id) => {
      const s = S[id], e = by.get(String(id)); if (!s || !e || !Array.isArray(s.m) || !Array.isArray(s.hr)) return;
      const lauf = LAUF_TYP.test(e.type || ''), rad = RAD_TYP.test(e.type || ''); if (!lauf && !rad) return;
      const dauer = (+e.moving_s || +e.dur_s) / 60, x = rad && Array.isArray(s.p) && s.p.some((w) => +w > 0) ? s.p : s.v; if (!(dauer >= 60) || !Array.isArray(x)) return;
      const I = s.m.map((m, i) => i).filter((i) => +s.m[i] >= 10 && +s.hr[i] > 60 && +x[i] > 0); if (I.length < 20) return;
      const xs = I.map((i) => +x[i]), mx = mittel(xs), cv = Math.sqrt(varianz(xs)) / mx; if (!(cv < (rad ? 0.35 : 0.2))) return; // Intervalle und Stop-and-go zählen nicht
      const h = Math.floor(I.length / 2), ef = (J) => mittel(J.map((i) => +x[i])) / mittel(J.map((i) => +s.hr[i]));
      const d = (ef(I.slice(0, h)) / ef(I.slice(h)) - 1) * 100;
      if (isFinite(d) && d > -10 && d < 30) out.push({ date: e.date, id: e.id, v: d, sport: lauf ? 'lauf' : 'rad', min: dauer });
    });
    return out;
  }
  function regelmaessig(E, heute) { // Wochen in Folge mit Ausdauertraining (mindestens 2 Einheiten oder 90 min) – und die letzte Pause
    const W = new Map();
    (E || []).forEach((e) => { if (!e || e.is_parent || !e.date || e.date > heute) return; const k = katVon(e.type); if (!['lauf', 'rad', 'schwimmen'].includes(k)) return; const m = (+e.moving_s || +e.dur_s) / 60; if (!(m >= 10)) return; const mo = montag(e.date), w = W.get(mo) || { n: 0, min: 0 }; w.n++; w.min += Math.min(m, 600); W.set(mo, w); });
    const aktiv = (mo) => { const w = W.get(mo); return !!w && (w.n >= 2 || w.min >= 90); };
    const mo0 = montag(heute); let mo = aktiv(mo0) ? mo0 : plus(mo0, -7), n = 0;
    while (aktiv(mo) && n < 520) { n++; mo = plus(mo, -7); }
    let pause = null, k = 0, ende = null;
    for (let i = 1; i <= 26; i++) { const m = plus(mo0, -7 * i); if (!aktiv(m)) { k++; if (!ende) ende = m; } else { if (k >= 2) { pause = { wochen: k, von: plus(ende, -7 * (k - 1)), bis: plus(ende, 6) }; break; } k = 0; ende = null; } }
    let n52 = 0; for (let i = 0; i < 52; i++) if (aktiv(plus(mo0, -7 * i))) n52++;
    return { wochen: n, seit: n ? plus(mo, 7) : null, pause, aktiv52: n52 };
  }
  // Die Anpassungsuhr: was sich wann verändert – Richtwerte aus Studien, individuell verschieden
  const ANPASSUNG = [
    { id: 'plasma', ab: 0.3, wann: 'Nach Tagen', titel: 'Mehr Blutplasma', text: 'Schon nach wenigen Tagen Training steigt das Plasmavolumen um rund 10 %. Mehr Blut pro Herzschlag: Der Puls bei gleichem Tempo sinkt.', zeigt: 'lauf', quelle: 'Sawka et al., Med Sci Sports Exerc 2000' },
    { id: 'mito', ab: 1.5, wann: 'Nach 1–2 Wochen', titel: 'Mehr Mitochondrien', text: 'Nach 7–10 Tagen mit je zwei Stunden lockerem Rad stiegen die Enzyme der Mitochondrien um etwa 30 %. Die Muskeln verbrennen mehr Fett und bilden bei gleichem Tempo weniger Laktat.', zeigt: 'entkopplung', quelle: 'Spina et al., J Appl Physiol 1996 · Holloszy & Coyle, J Appl Physiol 1984' },
    { id: 'kapillar', ab: 8, wann: 'Nach etwa 8 Wochen', titel: 'Mehr Kapillaren', text: 'Nach acht Wochen mit viermal 40 Minuten Rad pro Woche lag die Kapillardichte im Oberschenkel um etwa 20 % höher – mehr Sauerstoff erreicht jede Faser.', zeigt: 'lauf', quelle: 'Andersen & Henriksson, J Physiol 1977' },
    { id: 'sehne', ab: 12, wann: 'Nach 3 Monaten und länger', titel: 'Steifere Sehnen', text: 'Sehnen passen sich langsamer an: In Studien von meist 8–14 Wochen wurden sie steifer – vor allem bei schwerer Last über etwa 70 % der Maximalkraft. Dicker werden sie erst nach Monaten. Darum steigt der Laufumfang langsamer als die Ausdauer.', zeigt: 'kadenz', quelle: 'Bohm et al., Sports Med Open 2015 · Magnusson & Kjaer, J Physiol 2019' },
    { id: 'herz', ab: 26, wann: 'Nach 6–12 Monaten', titel: 'Ein größeres Herz', text: 'In einem Jahr Ausdauertraining wurde die Herzwand kräftiger; die linke Kammer wuchs erst nach etwa sechs Monaten. Mehr Blut pro Schlag – der Ruhepuls sinkt.', zeigt: 'puls', quelle: 'Arbab-Zadeh et al., Circulation 2014' },
    { id: 'jahre', ab: 52, wann: 'Über Jahre', titel: 'Ökonomie', text: 'Laufökonomie hängt an Technik, Sehnen und Kraft. Sie verbessert sich langsam über Jahre – Krafttraining beschleunigt das.', zeigt: 'lauf', quelle: 'Barnes & Kilding, Sports Med 2015' },
  ];
  const ANPASSUNG_PAUSE = { text: 'In einer Pause sinken Blutvolumen und VO2max zuerst – schon nach Tagen bis wenigen Wochen. Nach mehr als vier Wochen gehen auch Enzyme und Kapillaren im Muskel zurück, bei Trainierten bleiben sie aber über dem Stand von Untrainierten.', quelle: 'Mujika & Padilla, Sports Med 2000' };
  /* o: { einheiten, tage (Garmin-Tage), vo2 (Zeilen der VO2max-Schätzung), pmc, serie, athlet, heute } */
  function entwicklung(o) {
    const a = o.athlet || {}, h = o.heute, E = (o.einheiten || []).filter((e) => e && e.date && e.date <= h), out = { heute: h };
    const LP = laufPunkte(E, a), RP = radPunkte(E, a), SP = schwimmPunkte(E);
    out.lauf = metrik(LP, h, { id: 'lauf', gut: -1, pct: 2 });
    if (out.lauf) {
      const ref = Math.round(quantil(LP.filter((p) => p.date > plus(h, -365)).map((p) => p.hf), 0.5) / 5) * 5, tempo = (bpk) => (bpk ? (60 * bpk) / ref : null);
      out.lauf.ref = ref; out.lauf.tempo = { jetzt: out.lauf.jetzt ? tempo(out.lauf.jetzt.v) : null };
      Object.keys(out.lauf.vergleich).forEach((n) => { out.lauf.tempo[n] = tempo(out.lauf.vergleich[n].v); });
    }
    out.rad = metrik(RP, h, { id: 'rad', gut: 1, pct: 2 });
    if (out.rad) {
      const ref = Math.round(quantil(RP.filter((p) => p.date > plus(h, -365)).map((p) => p.hf), 0.5) / 5) * 5, w = (ef) => (ef ? ef * ref : null);
      out.rad.ref = ref; out.rad.watt = { jetzt: out.rad.jetzt ? w(out.rad.jetzt.v) : null };
      Object.keys(out.rad.vergleich).forEach((n) => { out.rad.watt[n] = w(out.rad.vergleich[n].v); });
    }
    out.schwimmen = metrik(SP, h, { id: 'schwimmen', gut: -1, pct: 2 });
    if (out.schwimmen) {
      const Z = SP.filter((p) => p.zuege).map((p) => ({ date: p.date, v: p.zuege }));
      out.schwimmen.zuege = metrik(Z, h, { id: 'zuege', gut: -1, pct: 3 });
      out.schwimmen.bahn = SP.length ? SP[0].bahn : 25;
    }
    const T = (o.tage || []).filter((d) => d && d.date && d.date <= h);
    const M = {};
    M.puls = metrik(T.filter((d) => +d.rhr > 25 && +d.rhr < 120).map((d) => ({ date: d.date, v: +d.rhr })), h, { id: 'puls', gut: -1, abs: 2, min: 7, minDamals: 10, tage: 28, minGesamt: 14 });
    M.hrv = metrik(T.filter((d) => +d.hrv > 5 && +d.hrv < 250).map((d) => ({ date: d.date, v: +d.hrv })), h, { id: 'hrv', gut: 1, pct: 5, min: 7, minDamals: 10, tage: 28, minGesamt: 14 });
    M.vo2 = metrik((o.vo2 || []).filter((r) => r && r.sport === 'run' && +r.vo2 > 0).map((r) => ({ date: r.date, v: +r.vo2 })), h, { id: 'vo2', gut: 1, abs: 1, tage: 60 });
    M.entkopplung = metrik(o.entkopplung || entkopplungPunkte(o.serie, E), h, { id: 'entkopplung', gut: -1, abs: 1.5, tage: 90, minGesamt: 4 });
    M.kadenz = metrik(LP.filter((p) => p.kad).map((p) => ({ date: p.date, v: p.kad })), h, { id: 'kadenz', gut: 1, abs: 2 });
    M.kontakt = metrik(LP.filter((p) => p.gct).map((p) => ({ date: p.date, v: p.gct })), h, { id: 'kontakt', gut: -1, pct: 3 });
    M.fitness = metrik((o.pmc || []).filter((r) => r && r.date && r.ctl != null).map((r) => ({ date: r.date, v: +r.ctl })), h, { id: 'fitness', gut: 1, abs: 3, tage: 3, min: 1, minDamals: 1, minGesamt: 14, fenster: 3 });
    out.marker = M;
    out.regel = regelmaessig(E, h);
    // Herzschläge im Training (12 Monate): Durchschnittspuls × Minuten jeder Einheit mit Puls
    let schlaege = 0, minuten = 0;
    E.forEach((e) => { if (e.is_parent || !(+e.avg_hr > 0) || e.date <= plus(h, -365)) return; const m = Math.min(16 * 60, (+e.moving_s || +e.dur_s) / 60); if (!(m > 0)) return; schlaege += +e.avg_hr * m; minuten += m; });
    out.training = { schlaege, stunden: minuten / 60 };
    return out;
  }
  // Der größte Vergleichszeitraum mit Daten, der etwas zeigt – sonst der kleinste mit Daten
  function bestVergleich(m, wunsch) {
    if (!m || !m.vergleich) return null;
    const K = wunsch ? [wunsch] : [3, 6, 12];
    for (const n of K) if (m.vergleich[n] && m.vergleich[n].richtung !== 0) return Object.assign({ monate: n }, m.vergleich[n]);
    for (const n of K) if (m.vergleich[n]) return Object.assign({ monate: n }, m.vergleich[n]);
    return null;
  }
  /* Fakten über dich – nur, was die Daten tragen. f: Formatierer { nf(x, d), mmss(s) }. → [{ id, text, sub, quelle, ziel, ton }] */
  function entwicklungFakten(EW, f, wunsch) {
    const F = [], nf = f.nf, wann = (n) => 'vor ' + (n === 12 ? 'einem Jahr' : n + ' Monaten');
    const L = EW.lauf, vl = bestVergleich(L, wunsch);
    if (L && L.jetzt && vl && vl.richtung !== 0) {
      const d = Math.round(Math.abs(vl.diff)), mar = Math.round((d * 42.195) / 100) * 100, besser = vl.richtung > 0;
      F.push({ id: 'lauf_km', ton: besser ? 'gut' : 'achtung', ziel: 'training/laufen',
        text: 'Ein Kilometer kostet dich ' + (besser ? 'heute ' : 'derzeit ') + d + ' Herzschläge ' + (besser ? 'weniger' : 'mehr') + ' als ' + wann(vl.monate) + (mar >= 200 ? ' – auf einem Marathon rund ' + nf(mar) + (besser ? ' weniger.' : ' mehr.') : '.'),
        sub: besser ? 'Mehr Blut pro Herzschlag und mehr Mitochondrien: Dein Herz muss für dasselbe Tempo seltener schlagen. Verglichen werden nur lockere Läufe, steigungsbereinigt.' : 'Hitze, Müdigkeit, ein Infekt oder eine Pause heben den Puls bei gleichem Tempo. Verglichen werden nur lockere Läufe, steigungsbereinigt.',
        quelle: besser ? 'Buchheit, Front Physiol 2014 · Sawka et al., Med Sci Sports Exerc 2000' : 'Buchheit, Front Physiol 2014 · Mujika & Padilla, Sports Med 2000' });
    }
    if (L && L.tempo && vl && L.tempo.jetzt && L.tempo[vl.monate] && vl.richtung !== 0) {
      const d = Math.round(L.tempo[vl.monate] - L.tempo.jetzt);
      if (Math.abs(d) >= 3) F.push({ id: 'tempo_puls', ton: d > 0 ? 'gut' : 'achtung', ziel: 'training/laufen', text: 'Bei Puls ' + L.ref + ' läufst du ' + (d > 0 ? 'heute' : 'derzeit') + ' etwa ' + f.mmss(L.tempo.jetzt) + '\u00a0/km – ' + wann(vl.monate) + ' waren es ' + f.mmss(L.tempo[vl.monate]) + '\u00a0/km.', sub: 'Geschätzt aus deinen lockeren Läufen: gleicher Puls, ' + Math.abs(d) + ' s pro Kilometer ' + (d > 0 ? 'schneller' : 'langsamer') + '.', quelle: 'Buchheit, Front Physiol 2014' });
    }
    const P = EW.marker && EW.marker.puls, vp = P ? bestVergleich(P, wunsch || 12) || bestVergleich(P) : null;
    if (P && P.jetzt && vp && vp.richtung !== 0) {
      const d = Math.round(Math.abs(vp.diff)), besser = vp.richtung > 0;
      F.push({ id: 'ruhepuls', ton: besser ? 'gut' : 'neutral', ziel: 'gesundheit/puls',
        text: besser ? 'Dein Herz schlägt in Ruhe ' + d + '-mal pro Minute seltener als ' + wann(vp.monate) + ' – rund ' + nf(Math.round((d * 1440) / 100) * 100) + ' Schläge weniger am Tag.' : 'Dein Ruhepuls liegt ' + d + ' Schläge höher als ' + wann(vp.monate) + '.',
        sub: besser ? 'Ein kräftigeres Herz und mehr Blutvolumen pumpen pro Schlag mehr Blut. In Studien senkte Ausdauertraining den Ruhepuls im Schnitt um etwa 3 bis 6 Schläge.' : 'Müdigkeit, Stress, ein Infekt, Hitze oder weniger Training heben den Ruhepuls. Ein einzelner Wert ist kein Befund – hält es an, ärztlich abklären.',
        quelle: 'Reimers et al., J Clin Med 2018' });
    }
    const R = EW.rad, vr = bestVergleich(R, wunsch);
    if (R && R.jetzt && vr && vr.richtung !== 0 && R.watt && R.watt[vr.monate]) {
      const d = Math.round(R.watt.jetzt - R.watt[vr.monate]);
      if (Math.abs(d) >= 3) F.push({ id: 'rad_watt', ton: d > 0 ? 'gut' : 'achtung', ziel: 'training/rad', text: 'Bei Puls ' + R.ref + ' trittst du ' + (d > 0 ? 'heute' : 'derzeit') + ' etwa ' + nf(Math.round(R.watt.jetzt)) + ' W – ' + wann(vr.monate) + ' waren es ' + nf(Math.round(R.watt[vr.monate])) + ' W.', sub: 'Geschätzt aus lockeren Fahrten: Watt pro Herzschlag mal Puls ' + R.ref + '. Drinnen und draußen gemischt – Hitze auf der Rolle drückt den Wert.', quelle: 'Allen & Coggan, Training and Racing with a Power Meter 2010' });
    }
    const K = EW.marker && EW.marker.entkopplung, vk = bestVergleich(K, wunsch);
    if (K && K.jetzt && vk && vk.richtung !== 0) F.push({ id: 'entkopplung', ton: vk.richtung > 0 ? 'gut' : 'achtung', ziel: 'training/buch', text: 'In langen Einheiten driftet dein Puls ' + (vk.richtung > 0 ? 'nur noch' : 'derzeit') + ' um ' + nf(K.jetzt.v, 1) + ' % – ' + wann(vk.monate) + ' waren es ' + nf(vk.v, 1) + ' %.', sub: 'Tempo bzw. Watt pro Herzschlag in der zweiten gegen die erste Hälfte. Unter 5 % gilt als stabile Grundlage – je kleiner, desto länger hältst du dein Tempo.', quelle: 'Maunder et al., Sports Med 2021 · Friel, The Triathlete’s Training Bible 2016' });
    const S = EW.schwimmen, z = S && S.zuege, vz = bestVergleich(z, wunsch);
    if (z && z.jetzt && vz && vz.richtung !== 0) F.push({ id: 'zuege', ton: vz.richtung > 0 ? 'gut' : 'neutral', ziel: 'training/schwimmen', text: 'Für 25 m brauchst du ' + (vz.richtung > 0 ? 'heute' : 'derzeit') + ' ' + nf(z.jetzt.v, 1) + ' Züge – ' + wann(vz.monate) + ' waren es ' + nf(vz.v, 1) + '.', sub: vz.richtung > 0 ? 'Weniger Züge heißt mehr Vortrieb pro Zug – die Technik wird ökonomischer.' : 'Mehr Züge sind nicht immer schlechter – bei höherem Tempo steigt die Zugzahl.', quelle: 'Costill et al., Int J Sports Med 1985' });
    if (EW.training && EW.training.schlaege > 1e6) F.push({ id: 'herz_training', ton: 'neutral', ziel: 'training/buch', text: 'Im Training hat dein Herz in den letzten 12 Monaten rund ' + nf(EW.training.schlaege / 1e6, 1) + ' Millionen Mal geschlagen – in ' + nf(Math.round(EW.training.stunden)) + ' Stunden.', sub: 'Durchschnittspuls mal Dauer jeder Einheit mit Pulsmessung.', quelle: '' });
    return F;
  }

  /* ==== Version 62: Verlauf einer Einheit – Anfang ==== */
  /* Rechnet mit dem Verlauf einer Einheit – auf dem Server mit Garmins Messpunkten (jede Sekunde, bei langen Einheiten alle
     2–4 Sekunden), in der App mit dem verdichteten Verlauf (höchstens rund 800 Fächer): Kennzahlen für jeden Kilometer,
     jedes Intervall und jeden frei gewählten Bereich, der Aufbau der Einheit (Intervalle, Tempoblöcke, Stufen), Anstiege,
     das Verhalten je Steigung, die Technik bei gleichem Tempo und die Ermüdung im Lauf. Ohne Darstellung. */
  const verlauf = (function () {
    const zahl = (x) => (x == null || !isFinite(+x) ? null : +x);
    function reiheAus(det) {
      const idx = {}; (det.metricDescriptors || []).forEach((m) => { idx[m.key] = m.metricsIndex; });
      let rows = (det.activityDetailMetrics || []).filter((r) => r && Array.isArray(r.metrics));
      const tk = idx.sumDuration != null ? 'sumDuration' : idx.sumElapsedDuration != null ? 'sumElapsedDuration' : idx.sumMovingDuration != null ? 'sumMovingDuration' : null;
      if (!tk || rows.length < 30) return null;
      rows = rows.filter((r) => zahl(r.metrics[idx[tk]]) != null).sort((a, b) => a.metrics[idx[tk]] - b.metrics[idx[tk]]);
      const col = (k) => (idx[k] == null ? null : rows.map((r) => zahl(r.metrics[idx[k]])));
      const voll = (c, min) => (c && c.filter((x) => x != null && (min == null || x > min)).length > rows.length * 0.3 ? c : null);
      const R = { n: rows.length, t0: 0, d0: 0, t: col(tk), d: voll(col('sumDistance')), v: voll(col('directSpeed')), g: voll(col('directGradeAdjustedSpeed')), hr: voll(col('directHeartRate'), 30),
        cad: voll(col('directDoubleCadence'), 0) || voll(col('directBikeCadence'), 0) || (voll(col('directRunCadence'), 0) ? col('directRunCadence').map((x) => (x == null ? null : x * 2)) : null),
        pw: voll(col('directPower')), el: voll(col('directElevation')), gct: voll(col('directGroundContactTime'), 0), vo: voll(col('directVerticalOscillation'), 0), sl: voll(col('directStrideLength'), 0), vr: voll(col('directVerticalRatio'), 0), temp: voll(col('directAirTemperature')),
        sta: voll(col('directAvailableStamina'), 0), pc: voll(col('directPerformanceCondition')) }; // sta, pc: Schätzwerte der Uhr (Stamina in %, Performance Condition −20 … +20)
      // Version 65: Lage (nur für die Richtungen der Strecke – die Spur selbst wird nicht abgelegt), Balance links in Prozent, Atemzüge pro Minute
      R.te = tk === 'sumDuration' ? col('sumElapsedDuration') : null; // Version 71: verstrichene Zeit – Stopps der Uhr zählen bei den schnellsten Stücken mit
      R.lat = voll(col('directLatitude')); R.lon = voll(col('directLongitude')); R.rr = voll(col('directRespirationRate'), 5);
      const bl = col('directGroundContactBalanceLeft'), br = col('directRightBalance');
      R.bal = voll(bl ? bl.map((x) => (x > 40 && x < 60 ? x : null)) : null) || voll(br ? br.map((x, i) => (x > 5 && x < 95 && R.pw && R.pw[i] >= 30 ? 100 - x : null)) : null); // Rad: nur, wenn getreten wird
      return R;
    }

    /* ---------- Bausteine ---------- */
    const mittelDt = (R) => (R.t[R.n - 1] - (R.t0 || 0)) / Math.max(1, R.n);
    // gleitendes Mittel über ein Zeitfenster (Sekunden), Lücken (null) bleiben außen vor
    function glatt(R, x, sek) {
      if (!x) return null;
      const h = Math.max(0, Math.round(sek / Math.max(0.5, mittelDt(R)) / 2)), n = x.length, out = new Array(n);
      let s = 0, c = 0, a = 0, b = -1; // Fenster [a, b]
      for (let i = 0; i < n; i++) {
        const lo = Math.max(0, i - h), hi = Math.min(n - 1, i + h);
        while (b < hi) { b++; if (x[b] != null) { s += x[b]; c++; } }
        while (a < lo) { if (x[a] != null) { s -= x[a]; c--; } a++; }
        out[i] = c ? s / c : null;
      }
      return out;
    }
    const anf = (R, i) => (i > 0 ? R.t[i - 1] : R.t0 || 0);
    const danf = (R, i) => (i > 0 ? R.d[i - 1] : R.d0 || 0);
    function indexBei(R, t) { let lo = 0, hi = R.n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (R.t[m] < t) lo = m + 1; else hi = m; } return lo; } // erstes i mit t[i] >= t
    function distBei(R, t) {
      if (!R.d) return null; if (t <= (R.t0 || 0)) return R.d0 || 0; if (t >= R.t[R.n - 1]) return R.d[R.n - 1];
      const i = indexBei(R, t), a = anf(R, i), b = R.t[i], da = danf(R, i), db = R.d[i]; if (da == null || db == null) return null;
      return b > a ? da + ((t - a) / (b - a)) * (db - da) : db;
    }
    function zeitBei(R, dist) { // Zeitpunkt, an dem die Strecke dist erreicht ist
      if (!R.d) return null; let lo = 0, hi = R.n - 1; if (dist >= R.d[hi]) return R.t[hi];
      while (lo < hi) { const m = (lo + hi) >> 1; if (R.d[m] < dist) lo = m + 1; else hi = m; }
      const a = anf(R, lo), b = R.t[lo], da = danf(R, lo), db = R.d[lo];
      return db > da ? a + ((dist - da) / (db - da)) * (b - a) : b;
    }
    // Höhe geglättet über etwa 100 m Weg (Laufen rund 30 s, Rad rund 12 s) – trifft Garmins Höhenmeter am besten
    function hoehe(R) {
      if (!R.el) return null; if (R.step) return R.el; if (R._els) return R._els; // verdichtet (step): schon geglättet
      const T = R.t[R.n - 1] - (R.t0 || 0), D = R.d ? R.d[R.n - 1] - (R.d0 || 0) : 0, v = D > 0 && T > 0 ? D / T : 3;
      R._els = glatt(R, R.el, Math.max(8, Math.min(40, 100 / Math.max(1, v))));
      return R._els;
    }
    const r1 = (x, n) => (x == null || !isFinite(x) ? null : +x.toFixed(n || 0));
    const tempoBei = (R, i) => { if (R.v) return R.v[i]; if (!R.d) return null; const dt = R.t[i] - anf(R, i); return dt > 0 && R.d[i] != null && danf(R, i) != null ? (R.d[i] - danf(R, i)) / dt : null; };
    /* Kennzahlen eines Zeitfensters [ta, tb] (Sekunden auf der Uhr) – für Kilometer, Runden, Intervalle und eigene Bereiche.
       Messpunkte am Rand zählen anteilig. Lauftechnik nur aus Punkten, in denen wirklich gelaufen wird. */
    function bereich(R, ta, tb, o) {
      const n = R.n, t0 = R.t0 || 0; ta = Math.max(t0, ta); tb = Math.min(R.t[n - 1], tb); if (!(tb - ta > 0.5)) return null;
      const E = hoehe(R), lauf = !o || o.sport !== 'rad';
      const S = { hr: 0, hrw: 0, hrx: 0, he: 0, hew: 0, g: 0, gw: 0, cad: 0, cadw: 0, pw: 0, pww: 0, gct: 0, gctw: 0, vo: 0, vow: 0, sl: 0, slw: 0, vr: 0, vrw: 0, auf: 0, ab: 0, steh: 0, bal: 0, balw: 0, rr: 0, rrw: 0, rot: 0, uv2: 0 };
      const rotAb = o && +o.hfmax > 120 ? 0.9 * o.hfmax : null, v2Ab = o && +o.vt2 > 80 ? +o.vt2 : null; // Version 71
      let i = indexBei(R, ta + 1e-9), e0 = null;
      for (; i < n; i++) {
        const a = anf(R, i), b = R.t[i]; if (a >= tb) break;
        const w = Math.min(15, Math.min(b, tb) - Math.max(a, ta)); if (!(w > 0)) continue;
        const v = tempoBei(R, i), cad = R.cad ? R.cad[i] : null;
        if (R.hr && R.hr[i] > 30) { S.hr += R.hr[i] * w; S.hrw += w; if (R.hr[i] > S.hrx) S.hrx = R.hr[i]; if (b > tb - 10) { S.he += R.hr[i] * w; S.hew += w; } if (rotAb && R.hr[i] >= rotAb) S.rot += w; if (v2Ab && R.hr[i] >= v2Ab) S.uv2 += w; }
        if (R.g && R.g[i] != null) { S.g += R.g[i] * w; S.gw += w; }
        if (R.pw && R.pw[i] != null) { S.pw += R.pw[i] * w; S.pww += w; }
        if (v != null && v < (lauf ? 0.6 : 1)) S.steh += w;
        if (R.bal && R.bal[i] != null && (!lauf || v == null || v >= 1.7)) { S.bal += R.bal[i] * w; S.balw += w; }
        if (R.rr && R.rr[i] > 5) { S.rr += R.rr[i] * w; S.rrw += w; }
        const dabei = lauf ? (v == null || v >= 1.7) && cad != null && cad >= 130 : cad != null && cad >= 30;
        if (cad != null && dabei) { S.cad += cad * w; S.cadw += w; }
        if (dabei && lauf) {
          if (R.gct && R.gct[i] > 0) { S.gct += R.gct[i] * w; S.gctw += w; }
          if (R.vo && R.vo[i] > 0) { S.vo += R.vo[i] * w; S.vow += w; }
          if (R.sl && R.sl[i] > 0) { S.sl += R.sl[i] * w; S.slw += w; }
          if (R.vr && R.vr[i] > 0) { S.vr += R.vr[i] * w; S.vrw += w; }
        }
        if (E && E[i] != null) { if (e0 != null) { const de = E[i] - e0; if (de > 0) S.auf += de; else S.ab -= de; } e0 = E[i]; }
      }
      const s = tb - ta, m = R.d ? distBei(R, tb) - distBei(R, ta) : null, k = R.hf || 1, k2 = R.hfab || k; // hf, hfab: Faktoren auf Garmins Höhenmeter (auf, ab)
      const out = { von: r1(ta, 1), bis: r1(tb, 1), s: r1(s, 1), m: m == null ? null : Math.round(m) };
      if (m > 5 && lauf) out.p = r1((s / m) * 1000, 1);
      if (m > 5 && !lauf) out.kmh = r1((m / s) * 3.6, 1);
      if (S.gw > s * 0.5 && S.g / S.gw > 0.3) out.gp = r1(1000 / (S.g / S.gw), 1);
      if (S.hrw > s * 0.5) { out.hf = Math.round(S.hr / S.hrw); out.hfx = Math.round(S.hrx); if (S.hew > 0) out.hfe = Math.round(S.he / S.hew); if (rotAb) out.rot = Math.round(S.rot); if (v2Ab) out.uv2 = Math.round(S.uv2); } // hfe: Puls in den letzten 10 Sekunden · rot, uv2 (Version 71): Sekunden ab 90 % der maximalen Herzfrequenz und über der zweiten Schwelle
      if (S.cadw > Math.min(20, s * 0.3)) out.kad = Math.round(S.cad / S.cadw);
      if (S.pww > s * 0.5) out.w = Math.round(S.pw / S.pww);
      if (S.gctw > Math.min(20, s * 0.3)) out.gct = Math.round(S.gct / S.gctw);
      if (S.vow > Math.min(20, s * 0.3)) out.vo = r1(S.vo / S.vow, 1);
      if (S.slw > Math.min(20, s * 0.3)) out.sl = Math.round(S.sl / S.slw);
      if (S.vrw > Math.min(20, s * 0.3)) out.vr = r1(S.vr / S.vrw, 1);
      if (S.balw > Math.min(30, s * 0.3)) out.bal = r1(S.bal / S.balw, 1); // Version 65: Balance (Prozent links)
      if (S.rrw > Math.min(30, s * 0.3)) out.atm = Math.round(S.rr / S.rrw); // Atemzüge pro Minute
      if (E) { out.auf = Math.round(S.auf * k); out.ab = Math.round(S.ab * k2); if (m > 20) out.st = r1((100 * (S.auf * k - S.ab * k2)) / m, 1); }
      if (S.steh > 3) out.steh = Math.round(S.steh);
      if (R.sta || R.pc || R.temp) { // Schätzwerte der Uhr: erster und letzter Wert im Fenster
        const i0 = indexBei(R, ta + 1e-9), i1 = Math.max(i0, Math.min(n - 1, indexBei(R, tb - 1e-9)));
        const erster = (A) => { for (let j = i0; j <= i1; j++) if (A[j] != null) return A[j]; return null; }, letzter = (A) => { for (let j = i1; j >= i0; j--) if (A[j] != null) return A[j]; return null; };
        if (R.sta && erster(R.sta) != null) out.sta = [Math.round(erster(R.sta)), Math.round(letzter(R.sta))];
        if (R.pc && letzter(R.pc) != null) out.pc = Math.round(letzter(R.pc));
        if (R.temp) { let q = 0, c = 0; for (let j = i0; j <= i1; j++) if (R.temp[j] != null) { q += R.temp[j]; c++; } if (c) out.temp = Math.round(q / c); }
      }
      if (out.hf && m > 5) out.mh = r1((m / s) * 60 / out.hf, 3); // Meter pro Herzschlag
      return out;
    }
    function kilometer(R, schritt, o) {
      if (!R.d) return []; const D = R.d[R.n - 1] - (R.d0 || 0), d0 = R.d0 || 0, L = []; schritt = schritt || 1000;
      let ta = R.t0 || 0;
      for (let k = 1; (k - 1) * schritt < D - 1; k++) {
        const voll = k * schritt <= D, tb = voll ? zeitBei(R, d0 + k * schritt) : R.t[R.n - 1];
        if (!voll && D - (k - 1) * schritt < Math.min(100, schritt / 10)) break;
        const x = bereich(R, ta, tb, o); if (x) { x.nr = k; if (!voll) x.teil = 1; L.push(x); }
        ta = tb;
      }
      return L;
    }

    /* ---------- Abschnitte erkennen ---------- */
    const quant = (v, q) => { const s = v.filter((x) => x != null && isFinite(x)).sort((a, b) => a - b); if (!s.length) return null; const p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo); };
    const med = (v) => quant(v, 0.5);
    const cv = (v) => { const m = v.reduce((s, x) => s + x, 0) / v.length; return m ? Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length) / m : 0; };
    const DIST_RUND = [100, 150, 200, 300, 400, 500, 600, 800, 1000, 1200, 1500, 1600, 2000, 2400, 3000, 4000, 5000];
    const ZEIT_RUND = [15, 20, 30, 40, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360, 420, 480, 600, 720, 900, 1200, 1500, 1800, 2100, 2400, 2700, 3000, 3600, 5400, 7200];
    const naechst = (x, L) => L.reduce((b, y) => (Math.abs(y - x) < Math.abs(b - x) ? y : b), L[0]);
    const zeitWort = (s) => (s < 90 ? Math.round(s) + ' s' : (Math.round(s / 6) / 10).toString().replace('.', ',') + ' min');
    const streckeWort = (m) => (m >= 1000 ? (m / 1000).toString().replace('.', ',') + ' km' : m + ' m');
    // Das Signal der Anstrengung: Laufen steigungsbereinigtes Tempo (sonst Tempo), Rad Leistung (sonst Tempo)
    function signal(R, sport) {
      if (sport === 'rad') return R.pw ? { x: R.pw, glatt: 20, min: 30 } : { x: R.v, glatt: 20, min: 1.5 };
      return { x: R.g || R.v, glatt: 8, min: 2.0 }; // unter 2 m/s (8:20 /km) wird gegangen
    }
    // zwei Gruppen (langsam, schnell) im Signal: 2-Mittel-Verfahren, dazu das Tal zwischen den beiden Gipfeln der Verteilung
    function zweiGruppen(R, xs, min) {
      const P = []; for (let i = 0; i < R.n; i++) { const w = Math.min(15, R.t[i] - anf(R, i)); if (xs[i] != null && xs[i] > min && w > 0) P.push([xs[i], w]); }
      if (P.length < 60) return null;
      const werte = P.map((p) => p[0]); let c1 = quant(werte, 0.2), c2 = quant(werte, 0.9);
      for (let k = 0; k < 12; k++) { let s1 = 0, w1 = 0, s2 = 0, w2 = 0; const th = (c1 + c2) / 2; P.forEach(([x, w]) => { if (x < th) { s1 += x * w; w1 += w; } else { s2 += x * w; w2 += w; } }); if (!w1 || !w2) break; c1 = s1 / w1; c2 = s2 / w2; }
      const lo = quant(werte, 0.01), hi = quant(werte, 0.99), nb = 40, H = new Array(nb).fill(0); let W = 0, w2 = 0; const th = (c1 + c2) / 2;
      P.forEach(([x, w]) => { const b = Math.max(0, Math.min(nb - 1, Math.floor(((x - lo) / Math.max(1e-9, hi - lo)) * nb))); H[b] += w; W += w; if (x >= th) w2 += w; });
      const Hs = H.map((_, i) => (H[Math.max(0, i - 1)] + 2 * H[i] + H[Math.min(nb - 1, i + 1)]) / 4);
      const fach = (c) => Math.max(0, Math.min(nb - 1, Math.floor(((c - lo) / Math.max(1e-9, hi - lo)) * nb))), b1 = fach(c1), b2 = fach(c2);
      let p1 = 0, p2 = 0, tal = Infinity;
      for (let i = Math.max(0, b1 - 3); i <= Math.min(nb - 1, b1 + 3); i++) p1 = Math.max(p1, Hs[i]);
      for (let i = Math.max(0, b2 - 3); i <= Math.min(nb - 1, b2 + 3); i++) p2 = Math.max(p2, Hs[i]);
      for (let i = b1; i <= b2; i++) tal = Math.min(tal, Hs[i]);
      return { c1, c2, th, abstand: c2 / c1 - 1, tal: tal / Math.max(1e-9, Math.min(p1, p2)), schnellAnteil: w2 / W, mitte: med(werte) };
    }
    // zusammenhängende schnelle Stücke über der Schwelle – kurze Lücken schließen, zu kurze Stücke verwerfen
    function stuecke(R, xs, th, luecke, minDauer) {
      const L = []; let a = null;
      for (let i = 0; i < R.n; i++) { const an = xs[i] != null && xs[i] >= th; if (an && a == null) a = i; if (!an && a != null) { L.push([a, i - 1]); a = null; } }
      if (a != null) L.push([a, R.n - 1]);
      const M = [];
      L.forEach((s) => { const v = M[M.length - 1]; if (v && anf(R, s[0]) - R.t[v[1]] < luecke) v[1] = s[1]; else M.push(s.slice()); });
      return M.filter((s) => R.t[s[1]] - anf(R, s[0]) >= minDauer);
    }
    const dauerVon = (R, s) => R.t[s[1]] - anf(R, s[0]);
    const streckeVon = (R, s) => (R.d ? R.d[s[1]] - danf(R, s[0]) : null);
    // Sätze: mindestens drei Stücke mit ähnlicher Dauer, die in gleichmäßigem Abstand aufeinander folgen
    function saetze(R, ST) {
      const D = ST.map((s) => dauerVon(R, s)), ord = ST.map((_, i) => i).sort((a, b) => D[a] - D[b]), G = [];
      let g = [];
      ord.forEach((i) => { if (g.length && D[i] > D[g[0]] * Math.max(1.3, 1 + 6 / D[g[0]])) { G.push(g); g = []; } g.push(i); });
      if (g.length) G.push(g);
      const out = [];
      G.forEach((grp) => {
        let idx = grp.slice().sort((a, b) => a - b); if (idx.length < 3) return;
        // gleichmäßiger Takt: Abstand von Start zu Start – das größte zusammenhängende Stück mit ähnlichem Abstand
        const start = idx.map((i) => anf(R, ST[i][0])), ab = start.slice(1).map((t, k) => t - start[k]), m = med(ab);
        let best = [0, 0], a = 0;
        for (let k = 0; k <= ab.length; k++) { if (k === ab.length || ab[k] > m * 1.6 || ab[k] < m * 0.55) { if (k - a > best[1] - best[0]) best = [a, k]; a = k + 1; } }
        idx = idx.slice(best[0], best[1] + 1); if (idx.length < 3) return;
        const dd = idx.map((i) => D[i]), mm = idx.map((i) => streckeVon(R, ST[i])).filter((x) => x != null);
        const st2 = idx.map((i) => anf(R, ST[i][0])), ab2 = st2.slice(1).map((t, k) => t - st2[k]);
        out.push({ idx, s: med(dd), m: mm.length === idx.length ? med(mm) : null, cvS: cv(dd), cvM: mm.length === idx.length ? cv(mm) : 9, cvTakt: cv(ab2) });
      });
      return out.sort((a, b) => a.idx[0] - b.idx[0]);
    }
    // Wie viel schneller als die Pausen dazwischen? Und geht es in den Stücken bergab (dann täuscht das Gefälle)?
    function kontrast(R, xs, ST, idx) {
      const dt = Math.max(0.5, mittelDt(R)), k = (sek) => Math.max(1, Math.round(sek / dt)), drin = [], aus = [], E = hoehe(R), st = [];
      idx.forEach((i, j) => {
        const [a, b] = ST[i]; for (let q = a; q <= b; q++) if (xs[q] != null) drin.push(xs[q]);
        const nx = idx[j + 1] != null ? ST[idx[j + 1]] : null, bis = nx ? Math.min(nx[0] - k(4), b + k(120)) : Math.min(R.n - 1, b + k(60));
        for (let q = b + k(6); q <= bis; q++) if (xs[q] != null) aus.push(xs[q]);
        if (j === 0) for (let q = Math.max(0, a - k(60)); q <= a - k(6); q++) if (xs[q] != null) aus.push(xs[q]);
        if (E && R.d && E[a] != null && E[b] != null && R.d[b] - R.d[a] > 20) st.push((100 * (E[b] - E[a])) / (R.d[b] - R.d[a]));
      });
      const hi = med(drin), lo = med(aus);
      return { k: hi && lo ? hi / lo - 1 : 0, st: st.length ? med(st) : 0 };
    }
    const satzGut = (g, sport, hin) => {
      if (hin) return g.cvS <= 0.22;
      if (g.st < -1.5) return false; // bergab: das Gefälle macht schnell, nicht der Läufer
      if (sport === 'rad') return g.s >= 60 && g.k >= 0.3 && g.cvS <= 0.12 && g.cvS + g.cvTakt <= (g.idx.length >= 5 ? 0.22 : g.idx.length === 4 ? 0.14 : 0.09); // Version 71: gefahrene Intervalle sind auf wenige Prozent gleich lang – Hügel und Verkehr sehen nur zufällig so aus, je weniger Stücke, desto eher
      if (g.s < 30) return g.idx.length >= 4 && g.cvS <= 0.3 && g.cvTakt <= 0.35 && g.k >= 0.3;
      return (g.cvS <= 0.15 || g.cvM <= 0.06) && g.cvTakt <= 0.25 && g.k >= 0.15;
    };
    function satzText(g) {
      const rd = g.m ? naechst(g.m, DIST_RUND) : null, rz = naechst(g.s, ZEIT_RUND);
      const passtM = rd && !g.rad && Math.abs(rd / g.m - 1) <= (g.s < 30 ? 0.12 : 0.05), passtS = Math.abs(rz / g.s - 1) <= 0.07, gueteM = passtM ? Math.abs(rd / g.m - 1) + g.cvM : 9, gueteS = Math.abs(rz / g.s - 1) + g.cvS; // Version 71: 1.000 m in 4:06 heißt „1 km“, nicht „4 min“
      if (passtM && !(g.rad && passtS) && (!passtS || (g.s < 30 ? g.cvM <= g.cvS : gueteM <= gueteS))) return g.idx.length + ' × ' + streckeWort(rd);
      if (passtS) return g.idx.length + ' × ' + zeitWort(rz);
      return g.idx.length + ' × ' + (!g.rad && g.m && g.cvM < g.cvS ? streckeWort(Math.round(g.m / 10) * 10) : zeitWort(g.s >= 600 ? Math.round(g.s / 60) * 60 : g.s >= 240 ? Math.round(g.s / 30) * 30 : Math.round(g.s / 5) * 5)); // Rad: nach Watt und Zeit, nicht nach Strecke
    }
    // Grenzen eines Stücks schärfen: dorthin, wo das fein geglättete Tempo die Mitte zwischen Pause und Belastung kreuzt.
    // Die Pause zählt dabei mindestens als lockerer Trab (c1) – wer vor dem Start steht, hat sonst eine zu frühe Grenze.
    function kanten(R, xs, fein, s, c1) {
      const dt = Math.max(0.5, mittelDt(R)), n = R.n, [a, b] = s, k = (sek) => Math.max(1, Math.round(sek / dt));
      const hi = med(fein.slice(a, b + 1).filter((x) => x != null)) || med(xs.slice(a, b + 1)), vor = xs.slice(Math.max(0, a - k(25)), Math.max(1, a - k(6))), nach = xs.slice(Math.min(n - 1, b + k(6)), Math.min(n, b + k(25)));
      const boden = Math.min(c1 * 0.9, hi * 0.8), lo1 = Math.min(Math.max(vor.length ? med(vor) : c1, boden), hi * 0.92), lo2 = Math.min(Math.max(nach.length ? med(nach) : c1, boden), hi * 0.92);
      const g1 = lo1 + 0.5 * (hi - lo1), g2 = lo2 + 0.5 * (hi - lo2);
      let a2 = a, b2 = b;
      if (fein[a] != null && fein[a] > g1) { for (let j = a; j >= Math.max(0, a - k(15)); j--) { if (fein[j] == null || fein[j] <= g1) break; a2 = j; } }
      else { for (let j = a; j <= Math.min(b - 1, a + k(15)); j++) { a2 = j; if (fein[j] != null && fein[j] > g1) break; } }
      if (fein[b] != null && fein[b] > g2) { for (let j = b; j <= Math.min(n - 1, b + k(15)); j++) { if (fein[j] == null || fein[j] <= g2) break; b2 = j; } }
      else { for (let j = b; j >= Math.max(a2 + 1, b - k(15)); j--) { b2 = j; if (fein[j] != null && fein[j] > g2) break; } }
      return [a2, b2];
    }
    // Stufen im gleichmäßigen Lauf: Sprünge im Mittel von 30-Sekunden-Fächern (binäre Teilung, jede Stufe mindestens 3 min, Unterschied mindestens 5 %)
    function stufen(R, xs, min) {
      const T0 = R.t0 || 0, T1 = R.t[R.n - 1], nb = Math.floor((T1 - T0) / 30); if (nb < 12) return [];
      const B = new Array(nb).fill(0), W = new Array(nb).fill(0);
      for (let i = 0; i < R.n; i++) { const w = Math.min(15, R.t[i] - anf(R, i)), b = Math.min(nb - 1, Math.floor((R.t[i] - T0 - 1e-6) / 30)); if (xs[i] != null && xs[i] > min && w > 0 && b >= 0) { B[b] += xs[i] * w; W[b] += w; } }
      const y = B.map((s, i) => (W[i] >= 12 ? s / W[i] : null));
      const mittel = (a, b) => { let s = 0, c = 0; for (let i = a; i < b; i++) if (y[i] != null) { s += y[i]; c++; } return c ? [s / c, c] : [null, 0]; };
      const sse = (a, b, m) => { let s = 0; for (let i = a; i < b; i++) if (y[i] != null) s += (y[i] - m) ** 2; return s; };
      const schnitte = [];
      (function teile(a, b, tiefe) {
        if (tiefe > 3 || b - a < 12) return;
        const [m, c] = mittel(a, b); if (m == null || c < 12) return;
        const ganz = sse(a, b, m); let best = null;
        for (let k = a + 6; k <= b - 6; k++) { const [m1, c1] = mittel(a, k), [m2, c2] = mittel(k, b); if (c1 < 5 || c2 < 5) continue; const rest = sse(a, k, m1) + sse(k, b, m2); if (!best || rest < best.rest) best = { k, rest, m1, m2, c1, c2 }; }
        if (!best) return;
        const sd = Math.sqrt(best.rest / Math.max(1, c - 2)), tw = Math.abs(best.m1 - best.m2) / Math.max(1e-9, sd * Math.sqrt(1 / best.c1 + 1 / best.c2));
        if (Math.abs(best.m1 / best.m2 - 1) < 0.05 || tw < 6) return;
        schnitte.push(best.k); teile(a, best.k, tiefe + 1); teile(best.k, b, tiefe + 1);
      })(0, nb, 0);
      const K = [0].concat(schnitte.sort((a, b) => a - b), [nb]), L = [];
      for (let i = 0; i < K.length - 1; i++) { const [m] = mittel(K[i], K[i + 1]); L.push({ von: T0 + K[i] * 30, bis: i === K.length - 2 ? T1 : T0 + K[i + 1] * 30, x: m }); }
      for (let i = L.length - 1; i > 0; i--) if (L[i].x != null && L[i - 1].x != null && Math.abs(L[i].x / L[i - 1].x - 1) < 0.04) { const d1 = L[i - 1].bis - L[i - 1].von, d2 = L[i].bis - L[i].von; L[i - 1] = { von: L[i - 1].von, bis: L[i].bis, x: (L[i - 1].x * d1 + L[i].x * d2) / (d1 + d2) }; L.splice(i, 1); }
      return L;
    }
    // Version 71: draußen rollst du immer wieder ein paar Sekunden (Kurve, Kreisel, Verkehr) – das ist keine Pause und soll kein Intervall zerteilen
    function ohneRollen(R, bis) {
      const x = R.pw.slice(); let a = null; const zu1 = (b) => { if (a != null && R.t[b] - anf(R, a) <= bis) for (let i = a; i <= b; i++) x[i] = null; a = null; };
      for (let i = 0; i < R.n; i++) { if (x[i] != null && R.pw[i] < 30) { if (a == null) a = i; } else if (a != null) zu1(i - 1); } return x;
    }
    /* Version 71: kurze Wechsel auf dem Rad (30/15, 40/20, Antritte) am feinen Verlauf → die harten Stücke [[a, b] …] oder null.
       Es zählt nur eine klare Reihe: ähnlich lange Stücke in gleichmäßigem Takt, deutlich über den Pausen; längere Serienpausen dürfen dazwischen liegen. */
    function kurzeWechsel(R) {
      if (!R.pw || mittelDt(R) > 3.2) return null; let vor = 0; const x = glatt(R, ohneRollen(R, 7).map((v) => (v == null ? vor : (vor = v))), 3), W = x.map((v) => (v == null ? 0 : v)), unten = Math.max(40, quant(W, 0.35)); let best = null;
      for (const q of [0.985, 0.96, 0.9, 0.82]) {
        const oben = quant(W, q); if (!(oben >= unten * 1.4)) continue;
        const ST = stuecke(R, x, unten + 0.5 * (oben - unten), 4, 6), D = ST.map((s) => dauerVon(R, s)), kurz = D.filter((d) => d >= 7 && d <= 52); if (kurz.length < 4) continue;
        const m = med(kurz), G = ST.map((s, i) => [s, D[i]]).filter(([, d]) => Math.abs(d - m) <= Math.max(4, m * 0.25)).map(([s]) => s); if (G.length < 4) continue;
        const st = G.map((s) => anf(R, s[0])), ab = st.slice(1).map((v, k) => v - st[k]), takt = med(ab), regel = ab.filter((v) => Math.abs(v - takt) <= Math.max(5, takt * 0.2)), bruch = ab.filter((v) => v > takt * 1.5).length;
        if (regel.length + bruch < ab.length * 0.9 || bruch > G.length / 4 || takt - m < 7) continue;
        const fremd = ST.filter((s) => s[0] > G[0][0] && s[1] < G[G.length - 1][1] && !G.includes(s)).length; if (fremd > G.length * 0.15) continue;
        const drin = [], aus = []; G.forEach((s, j) => { for (let i = s[0]; i <= s[1]; i++) drin.push(W[i]); if (G[j + 1]) for (let i = s[1] + 1; i < G[j + 1][0]; i++) aus.push(W[i]); }); if (!(med(drin) >= med(aus) * (G.length >= 6 ? 1.35 : 1.8))) continue;
        const an = med(drin), ausN = med(aus), voll = []; // eine Wiederholung, die ein Rollen zerteilt hat: Fehlt genau eine im Takt und war es dort hart, gehört sie dazu
        G.forEach((s, j) => { voll.push(s); if (!G[j + 1] || Math.abs(ab[j] - 2 * takt) > takt * 0.25) return; const v = st[j] + takt, lv = mittelSignal(R, W, v, v + m); if (lv >= ausN + 0.4 * (an - ausN)) voll.push([indexBei(R, v + 1e-6), Math.max(indexBei(R, v + 1e-6), indexBei(R, v + m))]); });
        const punkte = voll.length * (1 - cv(regel)); if (!best || punkte > best.punkte) best = { G: voll, punkte };
      }
      return best ? best.G : null;
    }
    /* Der Aufbau einer Einheit → { art: 'intervalle' | 'bloecke' | 'gleichmaessig', text, teile: [{ typ, nr, satz, von, bis, name }] }
       typ: ein · int · pause · block · haupt · aus. o.hinweis (aus Garmins Zusammenfassung, wenn ein Workout der Uhr lief):
       { n, s, ein } – Zahl und mittlere Dauer der aktiven Abschnitte, Dauer des Aufwärmens. */
    function struktur(R, o) {
      o = o || {}; const sport = o.sport === 'rad' ? 'rad' : 'lauf', Sg = signal(R, sport); if (!Sg.x || R.n < 60) return null;
      const x0 = sport === 'rad' && R.pw ? ohneRollen(R, 14) : Sg.x, xs = glatt(R, x0, Sg.glatt), fein = glatt(R, sport === 'rad' ? x0 : R.v || Sg.x, sport === 'rad' ? 8 : 4), T0 = R.t0 || 0, T1 = R.t[R.n - 1];
      const Z = zweiGruppen(R, xs, Sg.min); if (!Z) return null;
      const hin = o.hinweis && o.hinweis.n >= 2 ? o.hinweis : null, luecke = sport === 'rad' ? 12 : 5, kurz = sport === 'rad' ? 25 : 10;
      const rad = sport === 'rad', EIN = rad ? 'Einfahren' : 'Einlaufen', AUS = rad ? 'Ausfahren' : 'Auslaufen', mitW = rad && !!R.pw; // Rad: Namen ohne „laufen“, mit Leistungsmesser „Leistung“ statt „Tempo“
      const teile = [], push = (typ, von, bis, x) => { if (bis - von >= 5) teile.push(Object.assign({ typ, von: r1(von, 1), bis: r1(bis, 1) }, x || {})); };
      // 1 · Intervalle: die Schwelle, bei der die Stücke am regelmäßigsten sind (oder zur Uhr passen)
      let wahl = null;
      const kw = rad && !(hin && hin.s >= 60) ? kurzeWechsel(R) : null, kwA = kw ? anf(R, kw[0][0]) - 15 : 0, kwB = kw ? R.t[kw[kw.length - 1][1]] + 15 : 0, drau = (s) => !kw || R.t[s[1]] < kwA || anf(R, s[0]) > kwB; // Version 71: 30/15, 40/20 und Antritte auf dem Rad – im geglätteten Verlauf sind sie ein Block oder verschwinden ganz
      const teileAb = (th, l, k) => { // Rad: ein kurzer Durchhänger im Intervall (Kurve, Welle) trennt nicht – eine Pause ist deutlich leichter
        const ST = stuecke(R, xs, th, l, k); if (!rad) return ST; const M = [];
        ST.forEach((s) => { const v = M[M.length - 1], d = v ? anf(R, s[0]) - R.t[v[1]] : 0; if (v && d <= 45 && d <= 0.25 * Math.min(dauerVon(R, v), dauerVon(R, s)) && mittelSignal(R, xs, R.t[v[1]], anf(R, s[0])) >= Z.c1 + 0.3 * (Z.c2 - Z.c1)) v[1] = s[1]; else M.push(s.slice()); }); return M.filter(drau);
      };
      const suchen = (ruhig) => {
        for (const f of [0.3, 0.45, 0.6, 0.75, 0.9, 1.05]) {
          const th = Z.c1 + f * (Z.c2 - Z.c1), ST = ruhig ? stuecke(R, ruhig, th, 30, 180).filter(drau) : teileAb(th, luecke, kurz); if (ST.length < 2) continue;
          const SA = saetze(R, ST).map((g) => Object.assign(g, kontrast(R, xs, ST, g.idx))).filter((g) => satzGut(g, sport, null) && (!ruhig || g.s >= 240)), drin = new Set(SA.flatMap((g) => g.idx));
          const lose = ST.filter((s, i) => !drin.has(i) && dauerVon(R, s) >= 20).length;
          if (rad && !hin && SA.length) { const I = [...drin], a = Math.min(...I), b = Math.max(...I), fremd = ST.filter((s, i) => i > a && i < b && !drin.has(i) && dauerVon(R, s) >= 45).length; if (fremd > drin.size * 0.4 || (SA.length >= 3 && SA.some((g) => g.cvS + g.cvTakt > 0.06))) continue; } // zu viel anderes dazwischen: eine wellige Fahrt, kein Aufbau
          let punkte = SA.reduce((s, g) => s + g.idx.length * (1 - g.cvS - 0.5 * g.cvTakt), 0) - 0.35 * lose;
          if (hin) { const nach = ST.filter((s) => dauerVon(R, s) >= Math.max(kurz, hin.s * 0.35) && (!hin.ein || anf(R, s[0]) >= hin.ein - 45)); punkte = 20 - 3 * Math.abs(nach.length - hin.n) + 0.1 * punkte; }
          if (!wahl || punkte > wahl.punkte) wahl = { th, ST, SA, punkte, f };
        }
      };
      if (Z.abstand >= (sport === 'rad' ? 0.25 : 0.1) || hin) suchen(null);
      if (rad && !hin && Z.abstand >= 0.25 && !(wahl && wahl.SA.length && wahl.punkte >= 2.4)) { wahl = null; suchen(glatt(R, x0, 60)); } // lange, moderate Blöcke draußen schwanken so stark, dass erst mehr Glättung sie zeigt
      let reps = null; // [{ s: [a, b], satz, nr }]
      const einSatz = (ST) => { const dd = ST.map((s) => dauerVon(R, s)), mm = ST.map((s) => streckeVon(R, s)).filter((x) => x != null), g = { idx: ST.map((_, i) => i), s: med(dd), m: mm.length === ST.length ? med(mm) : null, cvS: cv(dd), cvM: mm.length === ST.length ? cv(mm) : 9, cvTakt: 0, rad }; const L = ST.map((s) => ({ s, satz: 0 })); L.SA = [g]; return L; };
      const eigen = wahl && wahl.SA.length && wahl.punkte >= 2.4 && !hin ? true : wahl && wahl.SA.length && wahl.punkte >= 2.4 && hin && Math.abs(wahl.SA.reduce((s, g) => s + g.idx.length, 0) - hin.n) <= Math.max(1, hin.n * 0.25);
      if (wahl && hin && !eigen) {
        const nach = wahl.ST.filter((s) => dauerVon(R, s) >= Math.max(kurz, hin.s * 0.35) && (!hin.ein || anf(R, s[0]) >= hin.ein - 45));
        if (Math.abs(nach.length - hin.n) <= Math.max(1, hin.n * 0.2)) { const SA = saetze(R, nach).filter((g) => satzGut(g, sport, hin)); reps = nach.map((s, i) => { const k = SA.findIndex((g) => g.idx.includes(i)); return { s, satz: k >= 0 ? k : null }; }); reps.SA = SA; const d2 = nach.map((s) => dauerVon(R, s)); if (nach.length === 2 && !SA.length && Math.abs(d2[0] / d2[1] - 1) <= 0.15) reps = einSatz(nach); }
      }
      if (!reps && eigen) {
        const erst = wahl.SA[0].idx[0], letzt = Math.max(...wahl.SA.map((g) => g.idx[g.idx.length - 1]));
        const kurzS = Math.min(...wahl.SA.map((g) => g.s)), lv = (s) => med(xs.slice(s[0], s[1] + 1)), stufe0 = med(wahl.SA.flatMap((g) => g.idx.map((i) => lv(wahl.ST[i]))));
        reps = []; wahl.ST.forEach((s, i) => { const k = wahl.SA.findIndex((g) => g.idx.includes(i)); if (k >= 0) reps.push({ s, satz: k }); else if (dauerVon(R, s) >= 30 && ((i > erst && i < letzt) || (dauerVon(R, s) >= kurzS * 0.5 && lv(s) >= stufe0 * 0.92))) reps.push({ s, satz: null }); });
        reps.SA = wahl.SA;
      }
      if (kw) { // kurze Wechsel und die Sätze davor oder danach: 4 × 4 min und danach 6 × 30 s – beides zählt
        const neben = reps && reps.SA.length ? reps.filter((q) => q.satz != null) : [], L = neben.map((q) => ({ s: q.s, satz: q.satz })).concat(einSatz(kw).map((q) => ({ s: q.s, satz: neben.length ? reps.SA.length : 0, fest: true }))).sort((x, y) => x.s[0] - y.s[0]), SX = (neben.length ? reps.SA : []).concat(einSatz(kw).SA), ord = [...new Set(L.map((q) => q.satz))];
        L.forEach((q) => { q.satz = ord.indexOf(q.satz); }); L.SA = ord.map((k) => SX[k]); reps = L;
      }
      // Version 71: zwei gleich lange Blöcke („2 × 20 min“) – ein Satz braucht oben drei, zwei lange sind aber genauso eindeutig
      if (!reps && Z.abstand >= (rad ? 0.18 : 0.08)) for (const f of [0.5, 0.65, 0.35]) {
        const ST = teileAb(Z.c1 + f * (Z.c2 - Z.c1), rad ? 30 : 20, 45), G2 = ST.filter((s) => dauerVon(R, s) >= 240), rest = ST.reduce((s, x) => s + dauerVon(R, x), 0) - G2.reduce((s, x) => s + dauerVon(R, x), 0); if (G2.length !== 2 || rest > 240) continue;
        const d = G2.map((s) => dauerVon(R, s)), lv = G2.map((s) => med(xs.slice(s[0], s[1] + 1))), K = kontrast(R, xs, G2, [0, 1]), dz = anf(R, G2[1][0]) - R.t[G2[0][1]];
        if (anf(R, G2[0][0]) - T0 < 180 || (d[0] + d[1]) / (T1 - T0) > 0.8) continue; // zwei Hälften mit einem Halt dazwischen sind keine Intervalle
        if (!(K.st > -1.5 && dz >= 45 && dz <= 1200) || mittelSignal(R, xs, R.t[G2[0][1]], anf(R, G2[1][0])) > Z.c1 + 0.45 * (Z.c2 - Z.c1)) continue; // dazwischen muss wirklich Pause sein
        if (Math.abs(d[0] / d[1] - 1) <= 0.15 && Math.abs(lv[0] / lv[1] - 1) <= 0.08 && K.k >= (rad ? 0.18 : 0.08)) { reps = einSatz(G2); break; }
        if (Math.abs(lv[0] / lv[1] - 1) <= 0.12 && dz >= 90 && Math.min(...d) >= 420 && K.k >= (rad ? 0.35 : 0.15) && (!rad || Math.abs(K.st) <= 2)) { reps = G2.map((s) => ({ s, satz: null })); reps.SA = []; break; } // 18 und 22 Minuten
      }
      if (!reps && Z.abstand >= (rad ? 0.45 : 0.3) && Z.tal <= (rad ? 0.3 : 0.2) && Z.schnellAnteil >= 0.05 && Z.schnellAnteil <= 0.65 && (!rad || R.pw)) { // deutlich zwei Tempi, aber unregelmäßig: Pyramide, Fahrtspiel
        const ST = teileAb(Z.th, luecke, rad ? 40 : 30), K = ST.length >= 3 ? kontrast(R, xs, ST, ST.map((_, i) => i)) : null;
        // Rad (Version 71): Hügel und Verkehr machen auch Wechsel – darum nur, wenn jedes Stück in sich ruhig gefahren ist und es nicht am Berg liegt
        const dt = Math.max(0.5, mittelDt(R)), rand = Math.round(12 / dt), ruhig = !rad || (K && Math.abs(K.st) <= 2 && med(ST.map((s) => { const X = xs.slice(s[0] + rand, s[1] - rand + 1).filter((x) => x != null); return X.length >= 5 ? cv(X) : 0; })) <= 0.1);
        const D = ST.map((s) => dauerVon(R, s)), PA = ST.slice(1).map((s, i) => anf(R, s[0]) - R.t[ST[i][1]]), geplant = !rad || (ST.length >= 3 && ST.length <= 14 && Math.max(...D) <= 6 * Math.min(...D) && cv(PA) <= 0.5); // geplante Wechsel haben ähnliche Pausen, eine wellige Fahrt nicht
        if (K && ST.length <= 20 && K.k >= (rad ? 0.45 : 0.2) && K.st > -1.5 && ruhig && geplant && D.every((d) => d < 1200)) { reps = ST.map((s) => ({ s, satz: null })); reps.SA = []; }
      }
      if (reps && reps.length >= 2) {
        let K = reps.map((r) => (r.fest ? r.s.slice() : kanten(R, xs, fein, r.s, Z.c1)));
        K = K.map((k, i) => { const nx = K[i + 1]; if (nx && k[1] >= nx[0]) { const m = (k[1] + nx[0]) >> 1; k[1] = m; nx[0] = m + 1; } return k; });
        const zaehler = {}; let frei = 0;
        push('ein', T0, anf(R, K[0][0]), { name: EIN });
        reps.forEach((r, i) => {
          const [a, b] = K[i], g = r.satz != null ? reps.SA[r.satz] : null;
          const nr = g ? (zaehler[r.satz] = (zaehler[r.satz] || 0) + 1) : ++frei;
          push('int', anf(R, a), R.t[b], Object.assign({ nr, name: g ? 'Intervall ' + nr + ' von ' + g.idx.length : 'Abschnitt ' + nr }, g ? { satz: r.satz } : {}));
          if (K[i + 1]) push('pause', R.t[b], anf(R, K[i + 1][0]), { nr: i + 1, name: 'Pause ' + (i + 1) });
        });
        push('aus', R.t[K[K.length - 1][1]], T1, { name: AUS });
        const text = reps.SA.length ? reps.SA.map(satzText).join(' + ') : reps.length + ' schnelle Abschnitte';
        return { art: 'intervalle', text, teile, saetze: reps.SA.map((g) => ({ n: g.idx.length, s: Math.round(g.s), m: g.m ? Math.round(g.m) : null, text: satzText(g) })), Z };
      }
      // 2 · Stufen im Tempo: Einlaufen, Tempoblock, schnelles Ende, Auslaufen – oder schlicht „Abschnitt n“, wenn das Muster nicht eindeutig ist
      const L = stufen(R, xs, Sg.min);
      if (L.length >= 2) {
        const ges = L.reduce((s, x) => s + (x.bis - x.von), 0), lang = L.slice().sort((a, b) => (b.bis - b.von) - (a.bis - a.von))[0];
        const rolle = (x) => (x === lang ? 0 : x.x >= lang.x * 1.05 ? 1 : x.x <= lang.x * 0.96 ? -1 : 0);
        let nb = 0, na = 0;
        L.forEach((x, i) => {
          const d = x.bis - x.von, erst = i === 0, letzt = i === L.length - 1, ro = rolle(x), vor = L[i - 1], nach = L[i + 1];
          if (erst && ro < 0 && d <= 1500 && d < ges * 0.4) push('ein', x.von, x.bis, { name: EIN });
          else if (letzt && ro < 0 && d <= 1200 && d < ges * 0.4) push('aus', x.von, x.bis, { name: AUS });
          else if (ro > 0 && letzt && vor && vor.x < x.x) { nb++; push('block', x.von, x.bis, { nr: nb, name: rad ? 'Starkes Ende' : 'Schnelles Ende' }); }
          else if (ro > 0 && erst && nach && nach.x < x.x) push('haupt', x.von, x.bis, { name: rad ? 'Starker Beginn' : 'Schneller Beginn', tempo: 1 });
          else if (ro > 0 && vor && nach && vor.x < x.x && nach.x < x.x) { nb++; push('block', x.von, x.bis, { nr: nb, name: (rad ? 'Block ' : 'Tempoblock ') + nb }); }
          else if (x === lang) push('haupt', x.von, x.bis, { name: 'Hauptteil' });
          else { na++; push('haupt', x.von, x.bis, { name: ro < 0 ? 'Ruhiger Teil' + (na > 1 ? ' ' + na : '') : 'Abschnitt ' + (i + 1), tempo: ro }); }
        });
        const bl = teile.filter((t) => t.typ === 'block'), faellt = L.every((x, i) => !i || x.x < L[i - 1].x), steigt = L.every((x, i) => !i || x.x > L[i - 1].x);
        if (bl.length) return { art: 'bloecke', text: bl.length === 1 ? bl[0].name.replace(/ 1$/, '') : bl.length + (rad ? ' Blöcke' : ' Tempoblöcke'), teile, Z };
        return { art: 'stufen', text: faellt ? (mitW ? 'Leistung fällt ab' : 'Tempo fällt ab') : steigt ? (rad ? (mitW ? 'Leistung steigt' : 'Tempo steigt') : 'Steigerungslauf') : mitW ? 'Wechselnde Leistung' : 'Wechselndes Tempo', teile, Z };
      }
      return { art: 'gleichmaessig', text: 'Gleichmäßig', teile: [], Z };
    }


    /* ---------- Version 71: der Aufbau aus den Runden der Uhr ----------
       U: { runden: [{ von, bis, s, m, rolle, ausloeser, schritt, ohneRolle }], schritte: [{ i, s, m, ziel }] } aus Garmins Originaldatei.
       Lief ein Workout, kennt jede Runde ihre Rolle und ihren Schritt mit Ziel – das ist genauer als jede Erkennung am Tempo und
       findet auch, was im Tempo kaum auffällt (Sweet Spot, Renntempo, ein einzelner Block). Ohne Workout helfen Runden, die du
       von Hand gedrückt hast. Runden nach Strecke (jeder Kilometer) sagen nichts über Intervalle. */
    const mittelSignal = (R, x, ta, tb) => { let s = 0, w = 0; for (let i = indexBei(R, ta + 1e-9); i < R.n; i++) { const a = anf(R, i); if (a >= tb) break; const d = Math.min(15, Math.min(R.t[i], tb) - Math.max(a, ta)); if (d > 0 && x[i] != null) { s += x[i] * d; w += d; } } return w > 0 ? s / w : null; };
    const nennText = (n, S0, g) => { // „5 × 1 km“ aus der Vorgabe des Workouts, sonst aus dem Gemessenen
      const mal = n > 1 ? n + ' × ' : '', T = S0 && S0.m ? streckeWort(Math.round(S0.m)) : S0 && S0.s ? zeitWort(S0.s) : null;
      if (T) return n > 1 ? mal + T : T + ' am Stück';
      return n > 1 ? satzText(g) : zeitWort(naechst(g.s, ZEIT_RUND)) + ' am Stück';
    };
    function saetzeAus(L, rad, schritte) { // gleiche Schritte (oder gleiche Länge und gleiches Ziel) gehören zu einem Satz
      const G = [];
      L.forEach((r, i) => {
        const S0 = schritte.get(r.schritt) || null, zl = S0 && S0.ziel ? S0.ziel.art + ':' + (S0.ziel.zone || Math.round(S0.ziel.von * 10) + '-' + Math.round(S0.ziel.bis * 10)) : '';
        const g = G.find((x) => (r.schritt != null && x.schritt === r.schritt) || (x.zl === zl && Math.abs(x.s / r.s - 1) <= (S0 && S0.s ? 0.05 : 0.12) && (!x.m || !r.m || Math.abs(x.m / r.m - 1) <= 0.12) && x.wert && r.wert && Math.abs(x.wert / r.wert - 1) <= (rad ? 0.15 : 0.08)));
        if (g) { g.idx.push(i); g.L.push(r); } else G.push({ schritt: r.schritt, zl, s: r.s, m: r.m, wert: r.wert, idx: [i], L: [r], S0 });
      });
      return G.map((g) => { const s = med(g.L.map((x) => x.s)), M = g.L.map((x) => x.m).filter((x) => x > 0); return Object.assign(g, { s, m: M.length === g.L.length ? med(M) : null, cvS: cv(g.L.map((x) => x.s)), cvM: M.length === g.L.length ? cv(M) : 9 }); });
    }
    /* Mehrere harte Stücke direkt hintereinander: Wechseln sie regelmäßig zwischen zwei Stufen, ist es ein Block Over-Under (mit dem Mittel
       der beiden Ziele); gleich starke gehören zusammen (jemand hat mittendrin die Taste gedrückt); alles andere bleibt einzeln. */
    function kette(T, SC, rad) {
      const S = T.map((r) => r.wert), alt = T.length >= 4 && S.slice(1).every((x, i) => Math.abs(x / S[i] - 1) >= 0.05 && (i === 0 || Math.sign(x - S[i]) === -Math.sign(S[i] - S[i - 1])));
      const eins = (L, x) => { const s = L.reduce((q, r) => q + r.s, 0), M = L.map((r) => r.m).filter((m) => m > 0); return Object.assign({}, L[0], { von: L[0].von, bis: L[L.length - 1].bis, s: +s.toFixed(1), m: M.length === L.length ? M.reduce((q, m) => q + m, 0) : null, wert: L.reduce((q, r) => q + r.wert * r.s, 0) / s }, x || {}); };
      const hoch = alt ? T.filter((q, i) => (S[1] > S[0]) === (i % 2 === 1)) : [], tief = alt ? T.filter((q) => !hoch.includes(q)) : [];
      if (alt && med(hoch.map((q) => q.wert)) / med(tief.map((q) => q.wert)) >= (rad ? 1.25 : 1.12)) return T.map((q) => (tief.includes(q) ? Object.assign({}, q, { rolle: 'pause' }) : q)); // großer Abstand: Intervalle mit aktiver Pause
      if (alt) {
        const Z = T.map((r) => (SC && SC.get(r.schritt) ? SC.get(r.schritt).ziel : null)), s = T.reduce((q, r) => q + r.s, 0), key = 'ou' + Math.round(s / 10); let schritt = null;
        if (SC && Z.every((z) => z && z.von > 0 && z.art === Z[0].art)) { schritt = key; if (!SC.has(key)) SC.set(key, { i: -1, s: Math.round(s / 5) * 5, m: null, ziel: { art: Z[0].art, von: r1(Z.reduce((q, z, i) => q + z.von * T[i].s, 0) / s, 2), bis: r1(Z.reduce((q, z, i) => q + z.bis * T[i].s, 0) / s, 2) } }); }
        return [eins(T, { ww: Math.floor(T.length / 2), schritt })];
      }
      const A = []; T.forEach((r) => { const v = A[A.length - 1]; if (v && r.ohneZiel && v[0].ohneZiel && Math.abs(r.wert / v[0].wert - 1) <= 0.06) v.push(r); else A.push([r]); }); return A.map((L) => (L.length > 1 ? eins(L, { schritt: null }) : L[0]));
    }
    function ausUhr(R, U, sport, hart) {
      const rad = sport === 'rad', Sg = signal(R, sport), EIN = rad ? 'Einfahren' : 'Einlaufen', AUS = rad ? 'Ausfahren' : 'Auslaufen'; if (!Sg.x || !U || !Array.isArray(U.runden)) return null;
      const SC = new Map((U.schritte || []).map((s) => [s.i, s])); let L = [];
      U.runden.filter((r) => r.s >= 3).forEach((r) => { // dieselbe Rolle im selben Schritt direkt hintereinander: automatische Runden im Schritt, zusammen ein Stück
        const rolle = r.ohneRolle && SC.get(r.schritt) && SC.get(r.schritt).rolle ? SC.get(r.schritt).rolle : r.rolle, v = L[L.length - 1];
        if (v && r.schritt != null && v.schritt === r.schritt && v.rolle === rolle) { v.bis = r.bis; v.s = +(v.s + r.s).toFixed(1); if (v.m != null && r.m != null) v.m += r.m; return; }
        L.push(Object.assign({}, r, { rolle }));
      });
      const T1 = R.t[R.n - 1]; L = L.filter((r) => r.von < T1 - 3).map((r) => Object.assign(r, { bis: Math.min(r.bis, T1), wert: mittelSignal(R, Sg.x, r.von, Math.min(r.bis, T1)) }));
      const mitRolle = L.some((r) => r.rolle !== 'aktiv') || (SC.size >= 2 && L.some((r) => r.schritt != null)); if (!mitRolle) return null;
      { const N = []; let K = []; const zu1 = () => { if (K.length) { K.forEach((r) => { const S0 = SC.get(r.schritt); r.ohneZiel = !(S0 && S0.ziel); }); N.push(...(K.length > 1 ? kette(K, SC, rad) : K)); K = []; } }; L.forEach((r) => { const v = K[K.length - 1]; if (r.rolle === 'aktiv' && r.wert > 0 && (!v || r.von - v.bis <= 3)) { K.push(r); return; } zu1(); if (r.rolle === 'aktiv' && r.wert > 0) K.push(r); else N.push(r); }); zu1(); L = N; } // Over-Under wird ein Block
      let A1 = L.filter((r) => r.rolle === 'aktiv' && r.s >= 5); if (!A1.length) return null;
      // Viele bauen auch das Ein- und Auslaufen als „Laufen“: ein deutlich ruhigeres Stück am Rand – oder eins ohne Ziel, wenn die anderen eins haben – ist keins der Intervalle
      const hatZiel = (r) => !!(SC.get(r.schritt) && SC.get(r.schritt).ziel), zu = rad ? 0.75 : 0.88;
      const rand = (r) => {
        if (r.wert == null || r.s < 180) return false; const X = A1.filter((q) => q !== r && q.wert > 0), m = X.length ? med(X.map((q) => q.wert)) : 0; if (r.wert < m * zu || (!hatZiel(r) && X.some(hatZiel) && r.wert < m * 1.02)) return true;
        return !hatZiel(r) && hart > 0 && r.wert < hart && X.some((q) => q.wert >= r.wert * 1.05 && (Math.abs(q.von - r.bis) <= 3 || Math.abs(r.von - q.bis) <= 3)); // geht ohne Pause in etwas Härteres über: noch das Einfahren
      };
      if (A1.length > 1) { while (A1.length > 1 && rand(A1[0])) { A1[0].rolle = 'ein'; A1 = A1.slice(1); } while (A1.length > 1 && rand(A1[A1.length - 1])) { A1[A1.length - 1].rolle = 'aus'; A1 = A1.slice(0, -1); } }
      const ein0 = L.indexOf(A1[0]), aus0 = L.indexOf(A1[A1.length - 1]), G = saetzeAus(A1, rad, SC).filter(Boolean), teile = [], push = (typ, von, bis, x) => { if (bis - von >= 3) teile.push(Object.assign({ typ, von: r1(von, 1), bis: r1(bis, 1) }, x)); };
      if (A1.length === 1 && A1[0].s < 300) return null; // ein einzelnes kurzes Stück ist kein Intervalltraining
      // Pyramide, Leiter, Fahrtspiel: Die Längen stecken ineinander (400–800–1.200–800–400) – das ist ein Aufbau, nicht „2 × 800 m + 2 × 400 m“
      const inein = G.some((g) => g.idx.length > 1 && G.some((h) => h !== g && h.idx.some((i) => i > Math.min(...g.idx) && i < Math.max(...g.idx)))), WG = G.map((g) => med(g.L.map((r) => r.wert || 0))).filter((x) => x > 0), steigend = G.length >= 3 && G.every((g) => g.L.length === 1) && !G.some((g) => g.L[0].ww), frei = ((inein && (G.length >= 3 || G.every((g) => g.L.length <= 2))) || steigend) && med(A1.map((r) => r.s)) >= 45 && WG.length > 0 && Math.max(...WG) / Math.min(...WG) <= (rad ? 1.35 : 1.25);
      const satzVon = new Map(); G.forEach((g, k) => g.L.forEach((r, j) => satzVon.set(r, frei ? [null, A1.indexOf(r) + 1] : [k, j + 1])));
      if (L[ein0].von - (R.t0 || 0) >= 3) push('ein', R.t0 || 0, L[ein0].von, { name: EIN });
      let offen = null, pn = 0;
      for (let i = ein0; i <= aus0; i++) {
        const r = L[i], s = satzVon.get(r);
        if (s) {
          if (offen) { push('pause', offen[0], r.von, { nr: ++pn, name: 'Pause ' + pn }); offen = null; }
          const [k, nr] = s, n = k == null ? 1 : G[k].L.length, S0 = SC.get(r.schritt);
          push('int', r.von, r.bis, Object.assign(r.ww ? { ww: r.ww } : {}, k == null ? { nr } : { nr, satz: k }, { name: n > 1 ? 'Intervall ' + nr + ' von ' + n : A1.length > 1 ? 'Abschnitt ' + (A1.indexOf(r) + 1) : 'Hauptteil' }, S0 && S0.ziel ? { ziel: S0.ziel } : {}, S0 && S0.s ? { soll_s: S0.s } : S0 && S0.m ? { soll_m: S0.m } : {}));
        } else if (!offen) offen = [r.von];
      }
      if (T1 - L[aus0].bis >= 3) push('aus', L[aus0].bis, T1, { name: AUS });
      const sollN = (S0) => { if (!S0) return null; let n = 1, da = false; SC.forEach((w) => { if (w.wdh > 1 && w.ab <= S0.i && S0.i < w.i) { n *= w.wdh; da = true; } }); return da && n <= 200 ? n : null; }; // wie oft der Schritt laut Workout dran war (auch in Serien)
      const SA = G.map((g) => ({ soll_n: sollN(g.S0), n: g.L.length, s: Math.round(g.s), m: g.m ? Math.round(g.m) : null, text: nennText(g.L.length, g.S0, g) + (g.L.every((x) => x.ww) ? ' Over-Under' : ''), ziel: g.S0 && g.S0.ziel ? g.S0.ziel : null, soll_s: g.S0 && g.S0.s ? g.S0.s : null, soll_m: g.S0 && g.S0.m ? g.S0.m : null }));
      if (frei) return { art: 'intervalle', text: A1.length + ' schnelle Abschnitte', teile, saetze: [], quelle: 'uhr', name: U.workout || null };
      const gross = SA.slice().sort((x, y) => y.n * y.s - x.n * x.s), text = SA.length <= 2 ? SA.map((x) => x.text).join(' + ') : gross[0].n >= 3 ? gross[0].text + ' und ' + (SA.length - 1) + ' weitere' : A1.length + ' Abschnitte';
      return { art: A1.length > 1 ? 'intervalle' : 'bloecke', text, teile, saetze: SA, quelle: 'uhr', name: U.workout || null };
    }
    /* Runden ohne Rolle: Zwift legt je Abschnitt des Workouts eine an, andere drücken die Lap-Taste. Wechseln sie klar zwischen hart und
       locker, sind es die Intervalle – auch Pyramiden, 30/15 oder 2 × 20 Minuten. Automatische Runden (jeder Kilometer) zählen nicht.
       hart: ab welchem Wert (Watt, m/s) ein Stück nach deinen Schwellen über locker liegt – hilft, die Grenze an der richtigen Stelle zu ziehen. */
    function ausRunden(R, U, sport, hart) {
      const rad = sport === 'rad', Sg = signal(R, sport), T1 = R.t[R.n - 1], min = rad ? 1.2 : 1.1; if (!Sg.x || (rad && !R.pw) || !U || !Array.isArray(U.runden)) return null;
      const L = U.runden.filter((r) => r.s >= 3 && r.von < T1 - 3).map((r) => ({ von: r.von, bis: Math.min(r.bis, T1), s: r.s, m: r.m || null, taste: r.ausloeser === 0, wert: mittelSignal(R, Sg.x, r.von, Math.min(r.bis, T1)) || 0 })); if (L.length < 3 || L.length > 300) return null;
      const K = L.slice(0, -1), gleich = (A, tol) => { const X = A.filter((x) => x > 0), m = X.length >= 2 ? med(X) : 0; return X.length >= 2 && X.filter((x) => Math.abs(x / m - 1) <= tol).length >= A.length * 0.8; };
      if (!K.some((r) => r.taste) && (gleich(K.map((r) => r.m), 0.02) || (gleich(K.map((r) => r.s), 0.01) && med(K.map((r) => r.s)) >= 240))) return null;
      const boden = 0.55 * Math.max(...L.map((r) => r.wert)); L.forEach((r) => { r.x = Math.max(r.wert, boden); }); // stehen, gehen, traben, rollen: alles Pause
      const V = [...new Set(L.map((r) => r.x))].sort((a, b) => a - b), ges = L.reduce((s, r) => s + r.s, 0), G = []; for (let i = 0; i < V.length - 1; i++) if (V[i + 1] / V[i] >= min) G.push([V[i], V[i + 1]]); if (!G.length) return null;
      const harte = (g) => L.filter((r) => r.x >= g[1] - 1e-9), nah = hart > 0 ? G.map((g) => [g, hart > g[0] && hart <= g[1] ? 0 : Math.abs(Math.log(Math.sqrt(g[0] * g[1]) / hart))]).sort((a, b) => a[1] - b[1])[0] : null;
      const g = nah && nah[1] <= 0.2 ? nah[0] : G.slice().reverse().find((q) => harte(q).reduce((s, r) => s + r.s, 0) >= ges * 0.12 || harte(q).length >= 3) || G[G.length - 1], A = [], H = new Set(harte(g));
      let T = []; const zu1 = () => { if (T.length) A.push(...kette(T.map((r) => Object.assign({ ohneZiel: true, schritt: null, rolle: 'aktiv' }, r)), null, rad)); T = []; };
      L.forEach((r) => { if (H.has(r)) { if (T.length && r.von - T[T.length - 1].bis > 3) zu1(); T.push(r); return; } zu1(); const v = A[A.length - 1]; if (v && v.rolle === 'pause' && r.von - v.bis <= 3) { v.bis = r.bis; v.s += r.s; } else A.push({ von: r.von, bis: r.bis, s: r.s, m: null, rolle: 'pause' }); }); zu1();
      if (!A.some((r) => r.rolle === 'pause') || A.filter((r) => r.rolle === 'aktiv').reduce((s, r) => s + r.s, 0) > ges * 0.8) return null;
      const S = ausUhr(R, { runden: A.map((r) => Object.assign({ schritt: null }, r)), schritte: [] }, sport, hart); if (S) S.quelle = 'runden'; return S;
    }
    // Runden von Hand (Lap-Taste) ohne Workout: die Grenzen der erkannten Intervalle auf deine Runden legen – die sind genauer
    function anRunden(R, U, S) {
      const M = ((U && U.runden) || []).filter((r) => r.ausloeser === 0 && r.s >= 8), I = (S && S.teile ? S.teile : []).filter((t) => t.typ === 'int'); if (S.quelle === 'uhr' || I.length < 2 || M.length < I.length) return S;
      const P = I.map((t) => M.filter((r) => Math.abs(r.von - t.von) <= 15 && Math.abs(r.bis - t.bis) <= 15).sort((a, b) => Math.abs(a.von - t.von) - Math.abs(b.von - t.von))[0] || null);
      if (P.filter(Boolean).length < I.length * 0.8) return S;
      I.forEach((t, i) => { const r = P[i]; if (!r) return; const j = S.teile.indexOf(t), vor = S.teile[j - 1], nach = S.teile[j + 1]; t.von = r.von; t.bis = r.bis; if (vor) vor.bis = r.von; if (nach) nach.von = r.bis; });
      S.quelle = 'runden'; return S;
    }
    /* Das Innere eines Intervalls: Anfang, Mitte und Ende (Drittel) – zeigt, ob du zu schnell angehst. Ab 45 Sekunden. */
    function drittel(R, t, O) {
      if (!(t.bis - t.von >= 45)) return null; const rad = O.sport === 'rad', d = (t.bis - t.von) / 3, L = [0, 1, 2].map((k) => bereich(R, t.von + k * d, t.von + (k + 1) * d, O));
      if (L.some((x) => !x)) return null; const w = L.map((x) => (rad ? x.w : x.gp && Math.abs(x.gp / (x.p || x.gp) - 1) > 0.02 ? x.gp : x.p)); if (w.some((x) => !(x > 0))) return null;
      return { w: w.map((x) => r1(x, rad ? 0 : 1)), hf: L.every((x) => x.hf) ? L.map((x) => x.hf) : null };
    }
    // Erholung: um wie viele Schläge der Puls in den 60 Sekunden nach dem Ende fällt (nur, wenn die Pause so lang ist)
    function erholung60(R, t, bis) {
      if (!R.hr || !t.hfe || !(bis - t.bis >= 58)) return null; let s = 0, w = 0;
      for (let i = indexBei(R, t.bis + 52); i < R.n; i++) { const a = anf(R, i); if (a >= t.bis + 64) break; const d = Math.min(5, R.t[i] - a); if (R.hr[i] > 30 && d > 0) { s += R.hr[i] * d; w += d; } }
      return w > 0 ? Math.round(t.hfe - s / w) : null;
    }
    /* Deine schnellsten Stücke über feste Strecken (Laufen) – steigungsbereinigt, wenn die Uhr das misst: Aus ihnen entsteht das kritische
       Tempo (Smyth & Muniz-Pumares 2020 rechnen es genau so aus Trainingsdaten). → { 400: Sekunden, … } */
    const STUECK_M = [400, 800, 1000, 1500, 3000, 5000, 10000, 21097.5];
    function schnellste(R) {
      if (!R.d || !R.v) return null; const n = R.n, D = new Float64Array(n), t = R.te && R.te.every((x) => x != null) ? R.te : R.t; let s = 0; const g = R.g || R.v;
      for (let i = 0; i < n; i++) { const w = Math.min(15, Math.max(0, R.t[i] - anf(R, i))), v = g[i] != null ? g[i] : R.v[i]; s += Math.max(0, Math.min(7.5, v || 0)) * w; D[i] = s; }
      const HS = new Float64Array(n), HW = new Float64Array(n); if (R.hr) for (let i = 0; i < n; i++) { const w = R.hr[i] > 60 ? Math.min(15, Math.max(0, R.t[i] - anf(R, i))) : 0; HS[i] = (i ? HS[i - 1] : 0) + w * (R.hr[i] || 0); HW[i] = (i ? HW[i - 1] : 0) + w; }
      const out = {}, hf = {}; let da = false;
      STUECK_M.forEach((m) => {
        if (D[n - 1] < m) return; let a = 0, best = Infinity, wo = null;
        for (let i = 0; i < n; i++) { while (a < i && D[i] - D[a + 1] >= m) a++; const st = D[i] - D[a]; if (st < m) continue; const dt = t[i] - t[a]; if (dt > 0 && (dt * m) / st < best) { best = (dt * m) / st; wo = [a, i]; } }
        if (isFinite(best) && m / best <= 7.2 && m / best >= 1.8) { out[Math.round(m)] = r1(best, 1); da = true; const w = HW[wo[1]] - HW[wo[0]]; if (m >= 1500 && w > 120) hf[Math.round(m)] = Math.round((HS[wo[1]] - HS[wo[0]]) / w); }
      });
      return da ? { be: out, bh: Object.keys(hf).length ? hf : null } : null; // bh: der mittlere Puls dazu – daran sieht man, ob es ein hartes Stück war
    }


    /* ---------- Anstiege, Steigung, Ermüdung, Tempo-Tabelle ---------- */
    // Steigung je Messpunkt in Prozent: geglättete Höhe über rund 60 m Weg
    function steigungen(R) {
      const E = hoehe(R); if (!E || !R.d) return null; if (R._st) return R._st;
      const n = R.n, out = new Array(n).fill(null); let a = 0, b = 0;
      for (let i = 0; i < n; i++) {
        while (a < i && R.d[i] - R.d[a] > 30) a++;
        while (b < n - 1 && R.d[b] - R.d[i] < 30) b++;
        const dd = R.d[b] - R.d[Math.max(0, a - 1)], de = E[b] != null && E[Math.max(0, a - 1)] != null ? E[b] - E[Math.max(0, a - 1)] : null;
        out[i] = de != null && dd >= 25 ? (100 * de) / dd : null;
      }
      R._st = out; return out;
    }
    // Anstiege: mindestens minHm Höhenmeter am Stück mit im Mittel mindestens 3 % – kurze Flachstücke (unter 5 m Verlust) unterbrechen nicht
    function anstiege(R, o) {
      const E = hoehe(R); if (!E || !R.d) return [];
      const rad = o && o.sport === 'rad', minHm = rad ? 40 : 20, minM = rad ? 800 : 300, L = [];
      let start = null, top = null;
      const fertig = () => {
        if (start != null && top != null && top > start) {
          // Der Anstieg beginnt, wo es wirklich bergauf geht – nicht am tiefsten Punkt eines langen flachen Anlaufs (der würde die Steigung verdünnen)
          const tol = Math.max(2, 0.1 * (E[top] - E[start])); let a = start; for (let j = start; j < top; j++) if (E[j] != null && E[j] <= E[start] + tol) a = j;
          const hm = E[top] - E[a], m = R.d[top] - R.d[a];
          if (hm >= minHm && m >= minM && (100 * hm) / m >= 3) L.push({ von: r1(anf(R, a), 1), bis: r1(R.t[top], 1), hm: Math.round(hm * (R.hf || 1)), m: Math.round(m), st: r1((100 * hm) / m, 1) });
        }
        start = null; top = null;
      };
      for (let i = 0; i < R.n; i++) {
        if (E[i] == null) continue;
        if (start == null) { start = i; top = i; continue; }
        if (E[i] < E[start] && top === start) { start = i; top = i; continue; } // noch kein Anstieg: tiefster Punkt wandert mit
        if (E[i] > E[top]) top = i;
        else if (E[top] - E[i] > 5) { fertig(); start = i; top = i; }
      }
      fertig();
      return L.sort((a, b) => b.hm - a.hm).slice(0, 5).sort((a, b) => a.von - b.von);
    }
    const ST_FACH = [[-99, -6, 'steil bergab'], [-6, -2, 'bergab'], [-2, 2, 'flach'], [2, 6, 'bergauf'], [6, 99, 'steil bergauf']];
    // Wie läufst (fährst) du je Steigung? Je Fach: Zeit, Tempo, steigungsbereinigtes Tempo, Puls, Watt, Schrittfrequenz, Schrittlänge
    function steigungsProfil(R, o) {
      const G = steigungen(R); if (!G) return null;
      const rad = o && o.sport === 'rad', vmin = rad ? 2 : 2.0, F = ST_FACH.map(() => ({ s: 0, m: 0, g: 0, gw: 0, hr: 0, hrw: 0, pw: 0, pww: 0, cad: 0, cadw: 0, sl: 0, slw: 0, gct: 0, gctw: 0 }));
      for (let i = 1; i < R.n; i++) {
        const w = Math.min(15, R.t[i] - R.t[i - 1]), v = R.v ? R.v[i] : null, st = G[i]; if (!(w > 0) || st == null || v == null || v < vmin) continue;
        const f = F[ST_FACH.findIndex((x) => st >= x[0] && st < x[1])]; if (!f) continue;
        f.s += w; f.m += Math.max(0, R.d[i] - R.d[i - 1]);
        if (R.g && R.g[i] != null) { f.g += R.g[i] * w; f.gw += w; }
        if (R.hr && R.hr[i] > 30) { f.hr += R.hr[i] * w; f.hrw += w; }
        if (R.pw && R.pw[i] != null) { f.pw += R.pw[i] * w; f.pww += w; }
        if (R.cad && R.cad[i] > (rad ? 30 : 130)) { f.cad += R.cad[i] * w; f.cadw += w; }
        if (!rad && R.sl && R.sl[i] > 0) { f.sl += R.sl[i] * w; f.slw += w; }
        if (!rad && R.gct && R.gct[i] > 0) { f.gct += R.gct[i] * w; f.gctw += w; }
      }
      const out = F.map((f, k) => (f.s < 45 ? null : Object.assign({ k, name: ST_FACH[k][2], s: Math.round(f.s), m: Math.round(f.m) }, rad ? { kmh: r1((f.m / f.s) * 3.6, 1) } : { p: r1((f.s / f.m) * 1000, 1) },
        f.gw > f.s * 0.5 ? { gp: r1(1000 / (f.g / f.gw), 1) } : {}, f.hrw > f.s * 0.5 ? { hf: Math.round(f.hr / f.hrw) } : {}, f.pww > f.s * 0.5 ? { w: Math.round(f.pw / f.pww) } : {}, f.cadw > f.s * 0.3 ? { kad: Math.round(f.cad / f.cadw) } : {}, f.slw > f.s * 0.3 ? { sl: Math.round(f.sl / f.slw) } : {}, f.gctw > f.s * 0.3 ? { gct: Math.round(f.gct / f.gctw) } : {}))).filter(Boolean);
      const flach = out.find((x) => x.k === 2), hoch = out.filter((x) => x.k > 2), runter = out.filter((x) => x.k < 2);
      return out.length >= 2 && flach && (hoch.length || runter.length) ? out : null;
    }
    /* Tempo-Tabelle eines Laufs: je Tempo-Fach (15 s/km breit, auf flachem Stück) Zeit, Schrittfrequenz, Bodenkontakt, vertikale Bewegung,
       Schrittlänge, vertikales Verhältnis, Puls und Watt – so lassen sich Läufe bei gleichem Tempo vergleichen. Gezählt wird nur
       gleichmäßiges Laufen (das Tempo über 6 s weicht höchstens 6 % vom Tempo über 30 s ab).
       → [[Fach, Sekunden, Schrittfrequenz, Bodenkontakt ms, Hub mm, Schrittlänge cm, Verhältnis ‰, Puls, Watt], …]; Fach f: Tempo 150 + 15·f bis 165 + 15·f s/km */
    function tempoTabelle(R) {
      if (!R.v) return []; const vs = glatt(R, R.v, 6), vl = glatt(R, R.v, 30), G = steigungen(R), F = {};
      for (let i = 1; i < R.n; i++) {
        const w = Math.min(15, R.t[i] - R.t[i - 1]), v = vs[i]; if (!(w > 0) || v == null || v < 2.0) continue;
        if (vl[i] == null || Math.abs(v / vl[i] - 1) > 0.06) continue; // nur gleichmäßiges Laufen: Antritte und Abbremsen (Intervalle) verfälschen die Technik je Tempo
        if (G && G[i] != null && Math.abs(G[i]) > 2) continue; if (R.cad && !(R.cad[i] >= 130)) continue;
        const p = 1000 / v, f = Math.floor((p - 150) / 15); if (f < 0 || f > 23) continue;
        const x = (F[f] = F[f] || { s: 0, cad: 0, cadw: 0, gct: 0, gctw: 0, vo: 0, vow: 0, sl: 0, slw: 0, vr: 0, vrw: 0, hr: 0, hrw: 0, pw: 0, pww: 0 });
        x.s += w;
        [['cad', R.cad, 0], ['gct', R.gct, 0], ['vo', R.vo, 0], ['sl', R.sl, 0], ['vr', R.vr, 0], ['hr', R.hr, 30], ['pw', R.pw, 0]].forEach(([k, A, min]) => { if (A && A[i] != null && A[i] > min) { x[k] += A[i] * w; x[k + 'w'] += w; } });
      }
      const m = (x, k, f) => (x[k + 'w'] > x.s * 0.5 ? Math.round((x[k] / x[k + 'w']) * (f || 1)) : null);
      return Object.keys(F).map((f) => +f).sort((a, b) => a - b).filter((f) => F[f].s >= 60).map((f) => { const x = F[f]; return [f, Math.round(x.s), m(x, 'cad'), m(x, 'gct'), m(x, 'vo', 10), m(x, 'sl'), m(x, 'vr', 10), m(x, 'hr'), m(x, 'pw')]; });
    }
    /* Version 71: Ruhige Stücke – mindestens sechs Minuten in gleichmäßigem Tempo (Laufen, steigungsbereinigt) oder mit gleichmäßiger
       Leistung (Rad). Nur dort sagt der Puls etwas über das Tempo: Bei kurzen Antritten hinkt er hinterher. Die ersten zwei Minuten zählen
       nicht mit, lange Stücke werden alle 20 Minuten geteilt. → [[Sekunden, s/km oder Watt, Puls], …], höchstens zehn, die mit dem höchsten
       Puls zuerst – daraus entsteht, was du bei deinem Schwellenpuls läufst oder trittst */
    function ruhigeStuecke(R, sport) {
      const rad = sport === 'rad', x = rad ? R.pw : R.g || R.v; if (!R.hr || !x) return null; const B = [], tol = rad ? 0.12 : 0.06; let b = null;
      for (let i = 0; i < R.n; i++) {
        const dt = Math.max(0, Math.min(15, R.t[i] - anf(R, i))), v = x[i] != null ? x[i] : rad ? 0 : R.v ? R.v[i] : 0;
        if (i && R.te && R.te[i] != null && R.te[i - 1] != null && R.te[i] - R.te[i - 1] - (R.t[i] - R.t[i - 1]) > 20) { if (b) B.push(b); b = null; B.push(null); } // die Uhr stand: danach steigt der Puls erst wieder an
        if (!b) b = { s: 0, x: 0, h: 0, hs: 0 }; b.s += dt; b.x += (v || 0) * dt; if (R.hr[i] > 60) { b.h += R.hr[i] * dt; b.hs += dt; } if (b.s >= 60) { B.push(b); b = null; }
      }
      const Q = B.map((q) => (q && q.s >= 50 && q.hs >= 35 && q.x / q.s > (rad ? 40 : 1.8) ? { v: q.x / q.s, h: q.h / q.hs, s: q.s } : null)), out = []; let L = [], aus = 0;
      const zu = () => { if (L.length >= 6) { const K = L.slice(2).filter((q) => !q.aus); for (let k = 0; k < K.length; k += 20) { const T = K.slice(k, k + 20); if (T.length < 4) break; const s = T.reduce((y, q) => y + q.s, 0), v = T.reduce((y, q) => y + q.v * q.s, 0) / s, h = T.reduce((y, q) => y + q.h * q.s, 0) / s; out.push([Math.round(s), rad ? Math.round(v) : r1(1000 / v, 1), Math.round(h)]); } } L = []; aus = 0; };
      for (let i = 0; i < Q.length; i++) {
        const q = Q[i]; if (!q) { zu(); continue; } const D = L.filter((y) => !y.aus); if (!D.length) { L.push(q); continue; } const m = D.reduce((y, z) => y + z.v, 0) / D.length, da = (z) => z && Math.abs(z.v / m - 1) <= tol;
        if (da(q)) L.push(q); else if (da(Q[i + 1]) && aus < 1 + L.length / 8) { aus++; L.push(Object.assign({ aus: true }, q)); } else { zu(); L.push(q); } // eine einzelne Minute daneben (Ampel, Kurve, Böe) beendet das Stück nicht
      }
      zu(); return out.length ? out.sort((y, z) => z[2] - y[2]).slice(0, 10) : null;
    }
    /* Ermüdung im Lauf: erstes gegen letztes Drittel bei gleichem Tempo (± 4 % um das mittlere Tempo, flach) – was sich an der Technik ändert.
       → { kad, gct, vo, sl, hf } je { a, e } (Anfang, Ende) – oder null, wenn zu wenig vergleichbare Zeit da ist */
    function ermuedung(R) {
      if (!R.v) return null; const T0 = R.t0 || 0, T1 = R.t[R.n - 1], T = T1 - T0; if (T < 35 * 60) return null;
      const vs = glatt(R, R.v, 10), G = steigungen(R), lauf = []; for (let i = 0; i < R.n; i++) if (vs[i] >= 2.0) lauf.push(vs[i]);
      const vm = med(lauf); if (!vm) return null;
      const S = [0, 1].map(() => ({ s: 0, cad: 0, cadw: 0, gct: 0, gctw: 0, vo: 0, vow: 0, sl: 0, slw: 0, hr: 0, hrw: 0, v: 0 }));
      for (let i = 1; i < R.n; i++) {
        const t = R.t[i] - T0, k = t < T / 3 ? 0 : t > (2 * T) / 3 ? 1 : -1, w = Math.min(15, R.t[i] - R.t[i - 1]), v = vs[i]; if (k < 0 || !(w > 0) || v == null) continue;
        if (k === 0 && t < 300) continue; // die ersten 5 Minuten: Puls und Schritt finden erst ihren Rhythmus
        if (Math.abs(v / vm - 1) > 0.04 || (G && G[i] != null && Math.abs(G[i]) > 2)) continue;
        const x = S[k]; x.s += w; x.v += v * w;
        [['cad', R.cad, 130], ['gct', R.gct, 0], ['vo', R.vo, 0], ['sl', R.sl, 0], ['hr', R.hr, 30]].forEach(([q, A, min]) => { if (A && A[i] != null && A[i] > min) { x[q] += A[i] * w; x[q + 'w'] += w; } });
      }
      if (S[0].s < 180 || S[1].s < 180) return null;
      const out = { s: [Math.round(S[0].s), Math.round(S[1].s)], p: r1(1000 / vm, 0) }, m = (x, q, n) => (x[q + 'w'] > x.s * 0.5 ? r1(x[q] / x[q + 'w'], n) : null);
      [['kad', 'cad', 1], ['gct', 'gct', 0], ['vo', 'vo', 1], ['sl', 'sl', 0], ['hf', 'hr', 0]].forEach(([n, q, d]) => { const a = m(S[0], q, d), e = m(S[1], q, d); if (a != null && e != null) out[n] = { a, e }; });
      return out;
    }
    // Verlauf verdichten: höchstens rund 800 Fächer, jedes mit Zeit und Strecke am Ende und den Mitteln der Messwerte
    function verdichten(R, ziel) {
      const T0 = R.t0 || 0, T = R.t[R.n - 1] - T0, step = Math.max(4, Math.ceil(T / (ziel || 800)));
      const K = ['v', 'hr', 'g', 'cad', 'pw', 'el', 'gct', 'vo', 'sl', 'vr', 'sta', 'pc', 'temp', 'bal', 'rr'], DEZ = { v: 2, g: 2, el: 1, vo: 1, vr: 1, bal: 1 }, E = hoehe(R);
      const X = { step, n: 0, t: [], d: R.d ? [] : null }; K.forEach((k) => { X[k] = R[k] ? [] : null; });
      let i = 0;
      for (let b = 1; i < R.n; b++) {
        const ende = b * step, S = {}, W = {}; let letzter = -1;
        while (i < R.n && R.t[i] - T0 <= ende + 1e-6) {
          const w = Math.min(15, R.t[i] - anf(R, i));
          K.forEach((k) => { const A = k === 'el' ? E : R[k]; if (A && A[i] != null && w > 0) { S[k] = (S[k] || 0) + A[i] * w; W[k] = (W[k] || 0) + w; } });
          letzter = i; i++;
        }
        if (letzter < 0) continue; // Lücke in der Aufzeichnung
        X.t.push(r1(R.t[letzter] - T0, 0)); if (X.d) X.d.push(Math.round(R.d[letzter] - (R.d0 || 0)));
        K.forEach((k) => { if (X[k]) X[k].push(W[k] ? r1(S[k] / W[k], DEZ[k] || 0) : null); });
        X.n++;
      }
      return X;
    }

    /* ---------- Version 65: Richtungen der Strecke, Balance, Atmung, Leistungszonen, Rennkorridor ---------- */
    const meterZw = (R, i, j) => Math.hypot((R.lat[i] - R.lat[j]) * 111320, (R.lon[i] - R.lon[j]) * 111320 * Math.cos((R.lat[i] * Math.PI) / 180));
    /* Wohin du unterwegs warst: je Viertel der Zeit die Strecke in acht Himmelsrichtungen (Promille) – genug, um den Wind einzuordnen.
       Die Spur selbst wird nicht abgelegt. → { q: [[8] × 4], d: [Meter je Viertel], art: 'runde' | 'wende' | 'strecke', weit: größter Abstand vom Start } */
    function kursAus(R) {
      if (!R.lat || !R.lon) return null; const T0 = R.t0 || 0, T = R.t[R.n - 1] - T0; if (!(T > 300)) return null;
      const Q = [0, 1, 2, 3].map(() => new Array(8).fill(0)), D = [0, 0, 0, 0]; let a = -1, ges = 0, start = -1, ende = -1;
      for (let i = 0; i < R.n; i++) {
        if (R.lat[i] == null || R.lon[i] == null) continue;
        if (start < 0) start = i; ende = i;
        if (a < 0) { a = i; continue; }
        const dy = (R.lat[i] - R.lat[a]) * 111320, dx = (R.lon[i] - R.lon[a]) * 111320 * Math.cos((R.lat[i] * Math.PI) / 180), d = Math.hypot(dx, dy);
        if (d < 25) continue; // erst ab 25 m Weg ist die Richtung verlässlich (GPS-Zittern im Stand)
        if (d < 2000 && R.t[i] - R.t[a] < 600) { const q = Math.min(3, Math.max(0, Math.floor(((R.t[i] - T0) / T) * 4))), k = Math.round((((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360) / 45) % 8; Q[q][k] += d; D[q] += d; ges += d; }
        a = i;
      }
      if (ges < 500 || start < 0) return null;
      let weit = 0; for (let i = start, schritt = Math.max(1, Math.floor(R.n / 240)); i <= ende; i += schritt) if (R.lat[i] != null && R.lon[i] != null) weit = Math.max(weit, meterZw(R, start, i));
      // Wendestrecke: Der Rückweg liegt auf dem Hinweg – der Punkt nach x Metern und der Punkt x Meter vor dem Ziel liegen dicht beieinander
      let spiegel = null;
      if (R.d) {
        const d0 = R.d[start], D = R.d[ende] - d0, ort = (m) => { let lo = start, hi = ende; while (lo < hi) { const mi = (lo + hi) >> 1; if (R.d[mi] == null || R.d[mi] < d0 + m) lo = mi + 1; else hi = mi; } for (let i = lo; i <= ende; i++) if (R.lat[i] != null && R.lon[i] != null) return i; return -1; };
        if (D > 500) { let q = 0, n = 0; for (let f = 0.1; f < 0.46; f += 0.05) { const i = ort(f * D), j = ort((1 - f) * D); if (i >= 0 && j >= 0) { q += meterZw(R, i, j); n++; } } if (n >= 4) spiegel = q / n; }
      }
      const art = meterZw(R, start, ende) > Math.max(300, 0.2 * ges) ? 'strecke' : spiegel != null && spiegel < Math.max(60, 0.12 * weit) ? 'wende' : 'runde';
      return { q: Q.map((z, q) => z.map((x) => (D[q] > 0 ? Math.round((1000 * x) / D[q]) : 0))), d: D.map((x) => Math.round(x)), art, weit: Math.round(weit) };
    }
    // Mittel einer Reihe über Zeitfenster, die eine Bedingung erfüllen → Wert oder null (unter minS Sekunden)
    function mittelWo(R, A, wo, minS, dez) {
      let q = 0, w = 0; for (let i = 1; i < R.n; i++) { const d = Math.min(15, R.t[i] - R.t[i - 1]); if (d > 0 && A[i] != null && wo(i)) { q += A[i] * d; w += d; } }
      return w >= (minS || 120) ? r1(q / w, dez == null ? 1 : dez) : null;
    }
    /* Balance links in Prozent: Mittel, erstes gegen letztes Drittel, locker gegen hart (unteres gegen oberes Drittel der Anstrengung).
       Laufen: Anteil der Bodenkontaktzeit links · Rad: Anteil der Leistung links (bei Messung an der Kurbelspinne: erste gegen zweite Kurbelhälfte) */
    function balanceAus(R, o) {
      if (!R.bal) return null; const T0 = R.t0 || 0, T = R.t[R.n - 1] - T0, lauf = !o || o.sport !== 'rad', X = lauf ? R.g || R.v : R.pw;
      const l = mittelWo(R, R.bal, () => true, 300); if (l == null) return null;
      const out = { l }, a = mittelWo(R, R.bal, (i) => R.t[i] - T0 < T / 3), e = mittelWo(R, R.bal, (i) => R.t[i] - T0 > (2 * T) / 3);
      if (a != null && e != null && T >= 1800) { out.a = a; out.e = e; }
      if (X) { const W = []; for (let i = 0; i < R.n; i++) if (R.bal[i] != null && X[i] != null && X[i] > (lauf ? 1.7 : 30)) W.push(X[i]); const u = quant(W, 1 / 3), ob = quant(W, 2 / 3);
        if (u != null && ob != null && ob > u * 1.08) { const lo = mittelWo(R, R.bal, (i) => X[i] != null && X[i] > (lauf ? 1.7 : 30) && X[i] <= u), hi = mittelWo(R, R.bal, (i) => X[i] != null && X[i] >= ob); if (lo != null && hi != null) { out.lo = lo; out.hi = hi; } } }
      return out;
    }
    // Atemzüge pro Minute: Mittel, Spitze (99. Perzentil) und – mit deinen Schwellen – je Bereich: unter VT1, dazwischen, darüber
    function atemAus(R, o) {
      if (!R.rr) return null; const m = mittelWo(R, R.rr, (i) => R.rr[i] > 5, 300, 0); if (m == null) return null;
      const out = { m, x: Math.round(quant(R.rr.filter((x) => x > 5), 0.99)) }, v1 = o && +o.vt1 > 60 ? +o.vt1 : null, v2 = o && +o.vt2 > v1 ? +o.vt2 : null;
      if (v1 && v2 && R.hr) { const z = [mittelWo(R, R.rr, (i) => R.hr[i] > 60 && R.hr[i] < v1, 120, 0), mittelWo(R, R.rr, (i) => R.hr[i] >= v1 && R.hr[i] < v2, 120, 0), mittelWo(R, R.rr, (i) => R.hr[i] >= v2, 60, 0)]; if (z.filter((x) => x != null).length >= 2) out.z = z; }
      return out;
    }
    const PZ_GRENZEN = [0.55, 0.75, 0.9, 1.05, 1.2, 1.5]; // Leistungszonen nach Coggan: Anteil der FTP
    /* Rad mit Leistungsmesser: Sekunden in den sieben Leistungszonen (10-s-Mittel), Zeit im Rennkorridor (30-s-Mittel zwischen lo und hi × FTP,
       das längste Stück am Stück – Lücken bis 20 s zählen nicht als Ende), Zeit darunter und darüber, Anteil ohne Druck auf dem Pedal */
    function leistungAus(R, o) {
      const ftp = o && +o.ftp > 50 ? +o.ftp : null; if (!R.pw || !ftp) return null;
      const p10 = glatt(R, R.pw, 10), p30 = glatt(R, R.pw, 30), pz = [0, 0, 0, 0, 0, 0, 0], K = Array.isArray(o.korr) && o.korr[0] > 0 && o.korr[1] > o.korr[0] ? o.korr : null;
      let roll = 0, fahrt = 0, drin = 0, drunter = 0, drueber = 0, lang = 0, lauf = 0, luecke = 0;
      for (let i = 1; i < R.n; i++) {
        const d = Math.min(15, R.t[i] - R.t[i - 1]), v = R.v ? R.v[i] : null; if (!(d > 0) || R.pw[i] == null) continue;
        const faehrt = v == null || v >= 2; if (!faehrt) continue;
        fahrt += d; if (R.pw[i] < 10) roll += d;
        const f = (p10[i] || 0) / ftp; let z = 0; while (z < 6 && f >= PZ_GRENZEN[z]) z++; pz[z] += d;
        if (K) { const g = (p30[i] || 0) / ftp;
          if (g >= K[0] && g <= K[1]) { drin += d; lauf += d + luecke; luecke = 0; if (lauf > lang) lang = lauf; }
          else { if (g > K[1]) drueber += d; else drunter += d; if (lauf > 0) { luecke += d; if (luecke > 20) { lauf = 0; luecke = 0; } } } }
      }
      if (fahrt < 300) return null;
      const out = { pz: pz.map((x) => Math.round(x)), roll: Math.round((100 * roll) / fahrt) };
      if (K) out.korr = { s: Math.round(drin), lang: Math.round(lang), drunter: Math.round(drunter), drueber: Math.round(drueber) };
      return out;
    }


    /* ---------- Version 71: Schwimmen im Becken ----------
       Der Verlauf aus Garmins Schnittstelle kennt im Becken nur den Puls. Strecke, Bahnen und Pausen stehen in der Originaldatei:
       F: { becken, bahnen: [{ von, s, aktiv, zuege, stil, start }], puls: [[Sekunde, Puls]], t0 } · o: { css, hfmax, vt2, becken }
       Ein Stück ist, was du ohne Pause schwimmst (ab 3 Sekunden Stehen beginnt ein neues). Mindestens drei gleich lange Stücke
       hintereinander sind ein Satz, ebenso ein Wechsel, der sich dreimal wiederholt (100 – 50 – 100 – 50 …).
       → { ganz, ab: { art, text, saetze, teile }, be, bahnen, x } */
    const SCHWIMM_M = [50, 100, 200, 300, 400, 800, 1000, 1500, 1900, 3800];
    /* Stücke gleicher Länge nach dem Tempo trennen: schnell und locker im Wechsel; ein ruhiges Stück ganz am Anfang oder Ende (Ein- und
       Ausschwimmen); zwei Sätze mit verschiedenem Tempo direkt hintereinander. Ein langsam werdender Satz bleibt ein Satz. */
    function tempoTeilen(idx, wert) {
      const p = (i) => wert[i].p100, n = idx.length; if (n === 2 && ((idx[0] === 0 && p(idx[0]) > p(idx[1]) * 1.06) || (idx[1] === wert.length - 1 && p(idx[1]) > p(idx[0]) * 1.06))) return [{ idx: [idx[0]] }, { idx: [idx[1]] }]; if (n < 3) return [{ idx }]; const d = idx.slice(1).map((i, k) => p(i) / p(idx[k]) - 1), rest = med(d.map(Math.abs));
      if (n >= 4 && d.every((x, k) => Math.abs(x) >= 0.05 && (!k || Math.sign(x) === -Math.sign(d[k - 1])))) { const A = idx.filter((_, k) => k % 2 === 0), B = idx.filter((_, k) => k % 2 === 1), a = med(A.map(p)) < med(B.map(p)); return [{ idx: a ? A : B, wechsel: 1 }, { idx: a ? B : A, locker: 1 }]; }
      let best = null; for (let k = 1; k < n; k++) {
        const A = idx.slice(0, k), B = idx.slice(k), u = med(A.map(p)) / med(B.map(p)) - 1, sprung = Math.abs(d[k - 1]); if (Math.abs(u) < 0.045 || sprung < 0.045 || sprung < (Math.min(A.length, B.length) === 1 ? 2.5 : 4) * rest) continue;
        if ((A.length === 1 && !(u > 0 && idx[0] === 0)) || (B.length === 1 && !(u < 0 && idx[n - 1] === wert.length - 1))) continue; // ein einzelnes Stück trennt nur als Ein- oder Ausschwimmen
        if (!best || sprung > best.s) best = { k, s: sprung };
      }
      return best ? tempoTeilen(idx.slice(0, best.k), wert).concat(tempoTeilen(idx.slice(best.k), wert)) : [{ idx }];
    }
    function schwimmAus(F, o) {
      o = o || {}; const pool = +(F && F.becken) > 0 ? +F.becken : +o.becken > 0 ? +o.becken : null; if (!F || !pool || !Array.isArray(F.bahnen)) return null;
      const mitStart = F.t0 && F.bahnen.every((b) => b.start), LB = F.bahnen.map((b) => Object.assign({}, b, { von: mitStart ? b.start - F.t0 : b.von }));
      const ak = LB.filter((b) => b.aktiv && b.s > 5); if (ak.length < 4) return null;
      const mb = med(ak.map((b) => b.s)); ak.forEach((b) => { b.gut = b.s >= mb * 0.62 && b.s <= mb * 2.4; }); // eine verpasste oder doppelt gezählte Wende verrät sich an der Zeit der Bahn
      const P = Array.isArray(F.puls) ? F.puls : [], hfIn = (a, b) => { let s = 0, n = 0, x = 0, rot = 0, uv = 0, l = null; for (const [t, h] of P) { if (t < a || t > b) continue; s += h; n++; if (h > x) x = h; const d = l == null ? 1 : Math.min(8, t - l); l = t; if (o.hfmax && h >= 0.9 * o.hfmax) rot += d; if (o.vt2 && h >= o.vt2) uv += d; } return n >= 3 ? { hf: Math.round(s / n), hfx: x, rot, uv2: uv } : null; };
      // 1 · Stücke
      const ST = []; let letzte = null;
      LB.forEach((b) => {
        if (!b.aktiv || !(b.s > 5)) { letzte = null; return; }
        const luecke = letzte ? b.von - (letzte.von + letzte.s) : 99; if (!letzte || luecke >= 3) ST.push({ L: [] }); ST[ST.length - 1].L.push(b); letzte = b;
      });
      const wert = ST.map((x) => {
        const L = x.L, von = L[0].von, z = L[L.length - 1], bis = z.von + z.s, s = L.reduce((q, b) => q + b.s, 0), m = L.length * pool, H = hfIn(von, bis) || {}, ZG = L.filter((b) => b.zuege > 0), stil = {};
        L.forEach((b) => { if (b.stil) stil[b.stil] = (stil[b.stil] || 0) + 1; }); const st = Object.keys(stil).sort((p, q) => stil[q] - stil[p])[0] || null, e = hfIn(bis - 9, bis + 1);
        const y = { von: r1(von, 1), bis: r1(bis, 1), s: r1(s, 1), m, p100: r1((s / m) * 100, 1), bz: L.map((b) => r1(b.s, 1)) }; if (st) y.stil = st; if (ZG.length >= L.length * 0.6) { y.zuege = r1(ZG.reduce((q, b) => q + b.zuege, 0) / ZG.length, 1); y.swolf = Math.round(s / L.length + y.zuege); }
        ['hf', 'hfx', 'rot', 'uv2'].forEach((k) => { if (H[k] != null) y[k] = H[k]; }); if (e) y.hfe = e.hf;
        if (L.length >= 6 || (L.length >= 3 && s >= 45)) { const k = Math.max(1, Math.floor(L.length / 3)), teil = (A) => (A.reduce((q, b) => q + b.s, 0) / (A.length * pool)) * 100, a = teil(L.slice(0, k)), c = teil(L.slice(-k)), mi = L.slice(k, -k).length ? teil(L.slice(k, -k)) : (a + c) / 2; y.dr = { w: [a, mi, c].map((q) => r1(q, 1)) }; }
        if (L.some((b) => !b.gut)) y.unsicher = 1; return y;
      });
      wert.forEach((y, i) => { const nx = wert[i + 1]; if (nx) { y.ps = Math.round(nx.von - y.bis); if (y.hfe && y.ps >= 8) { const n = hfIn(nx.von - 4, nx.von); if (n) y.fall = y.hfe - n.hf; } if (y.hfe && y.ps >= 58) { const n = hfIn(y.bis + 54, y.bis + 64); if (n) y.er60 = y.hfe - n.hf; } } });
      // 2 · Sätze: gleiche Länge hintereinander, sonst ein Muster aus zwei bis vier Längen
      const G = []; for (let i = 0; i < wert.length;) { let j = i + 1; while (j < wert.length && wert[j].m === wert[i].m && (wert[j].stil === 'technik') === (wert[i].stil === 'technik')) j++; G.push({ idx: Array.from({ length: j - i }, (_, k) => i + k) }); i = j; }
      { const N = G.flatMap((g) => tempoTeilen(g.idx, wert)); G.length = 0; N.forEach((g) => G.push(g)); }
      if (!G.some((g) => g.idx.length >= 3)) for (let k = 2; k <= 4; k++) { // 100 – 50 – 100 – 50 …
        let fund = null; for (let a = 0; a + 3 * k <= wert.length && !fund; a++) { let n = k; while (a + n < wert.length && wert[a + n].m === wert[a + n - k].m) n++; const w = Math.floor(n / k); if (w >= 3 && new Set(wert.slice(a, a + k).map((x) => x.m)).size > 1) fund = [a, w]; }
        if (fund) { const [a, w] = fund, drin = new Set(Array.from({ length: k * w }, (_, q) => a + q)); const N = G.map((g) => ({ idx: g.idx.filter((q) => !drin.has(q)) })).filter((g) => g.idx.length); for (let q = 0; q < k; q++) N.push({ idx: Array.from({ length: w }, (_, z) => a + q + z * k), muster: k }); G.length = 0; N.sort((x, y) => x.idx[0] - y.idx[0]).forEach((g) => G.push(g)); break; }
      }
      const css = +o.css > 40 ? +o.css : null, SZ = [], istHaupt = (g) => { const L = g.idx.map((i) => wert[i]), m = L[0].m, p = med(L.map((x) => x.p100)); return !g.locker && (L.length >= 3 || (L.length >= 2 && m >= 300)) && L[0].stil !== 'technik' && (!css || p <= css * 1.14); };
      let HS = G.filter(istHaupt); const tempoG = (g) => med(g.idx.map((i) => wert[i].p100)); if (css && HS.some((g) => tempoG(g) <= css * 1.04)) HS = HS.filter((g) => tempoG(g) <= css * 1.08); // 8 × 25 schnell und danach 4 × 100 locker: Das Lockere ist kein zweiter Hauptsatz
      const locker = new Set(G.filter((g) => g.locker).flatMap((g) => g.idx)); HS.forEach((g) => { g.satz = SZ.length; const L = g.idx.map((i) => wert[i]); const nm = L.length + ' × ' + streckeWort(L[0].m), Q = g.wechsel || g.muster ? null : serien(L, nm, 20); SZ.push(Object.assign({ n: L.length, s: Math.round(med(L.map((x) => x.s))), m: L[0].m, text: Q ? Q.text : nm }, Q ? { serien: Q.s } : {})); });
      // Pyramide oder einzelne lange Stücke ohne Satz: alles, was nah an der CSS ist
      let frei = []; if (!HS.length && css) { frei = wert.map((x, i) => i).filter((i) => wert[i].m >= 100 && wert[i].stil !== 'technik' && wert[i].p100 <= css * 1.06 && i > 0); if (frei.length < 3) frei = []; }
      const erst = HS.length ? Math.min(...HS.map((g) => g.idx[0])) : frei.length ? frei[0] : 0, letzt = HS.length ? Math.max(...HS.map((g) => g.idx[g.idx.length - 1])) : frei.length ? frei[frei.length - 1] : wert.length - 1;
      const satz = new Map(); HS.forEach((g) => g.idx.forEach((i, k) => satz.set(i, [g.satz, k + 1, g.idx.length]))); let fn = 0, pn = 0; const teile = [];
      wert.forEach((y, i) => {
        const vT = teile[teile.length - 1]; if (locker.has(i) && !satz.has(i) && i > erst && i < letzt && vT && vT.typ === 'pause') { vT.bis = y.ps >= 3 && wert[i + 1] ? wert[i + 1].von : y.bis; vT.s = Math.round(vT.bis - vT.von); vT.aktiv = y.m; return; } // „50 schnell, 50 locker“: die lockere Bahn ist die Pause
        const s = satz.get(i), f = frei.includes(i), rand = (HS.length || frei.length) && (i < erst || i > letzt), x = Object.assign({}, y); delete x.bz;
        if (s) Object.assign(x, { typ: 'int', satz: s[0], nr: s[1], name: streckeWort(y.m) + ' · ' + s[1] + ' von ' + s[2] }); else if (f) Object.assign(x, { typ: 'int', nr: ++fn, name: streckeWort(y.m) });
        else if (rand && i < erst && y.stil !== 'technik') Object.assign(x, { typ: 'ein', name: 'Einschwimmen' }); else if (rand && i > letzt && y.stil !== 'technik') Object.assign(x, { typ: 'aus', name: 'Ausschwimmen' });
        else Object.assign(x, { typ: 'haupt', name: y.stil === 'technik' ? 'Technik ' + streckeWort(y.m) : streckeWort(y.m) });
        teile.push(x); if (y.ps >= 3) teile.push({ typ: 'pause', nr: ++pn, von: y.bis, bis: wert[i + 1].von, s: y.ps, name: 'Pause ' + pn });
      });
      // 3 · schnellste Strecken am Stück
      const be = {}; SCHWIMM_M.forEach((d) => { const k = d / pool; if (k < 1 || k % 1) return; let best = Infinity; ST.forEach((x) => { for (let i = 0; i + k <= x.L.length; i++) { const W = x.L.slice(i, i + k); if (W.some((b) => !b.gut || b.stil === 'technik')) continue; const s = W.reduce((q, b) => q + b.s, 0); if (s < best) best = s; } }); if (isFinite(best)) be[d] = r1(best, 1); });
      const ges = wert.reduce((q, x) => q + x.s, 0), mm = wert.reduce((q, x) => q + x.m, 0), T1 = wert[wert.length - 1].bis, Hg = hfIn(0, T1) || {}, ZG = wert.filter((x) => x.zuege), zm = ZG.reduce((q, x) => q + x.m, 0);
      const ganz = Object.assign({ von: 0, bis: T1, s: r1(T1, 0), schwimm_s: Math.round(ges), m: mm, p100: r1((ges / mm) * 100, 1), stuecke: wert.length }, zm ? { zuege: r1(ZG.reduce((q, x) => q + x.zuege * x.m, 0) / zm, 1), swolf: Math.round(ZG.reduce((q, x) => q + x.swolf * x.m, 0) / zm) } : {}, Hg);
      // Verlauf für das Diagramm: alle fünf Sekunden Tempo (0 in der Pause) und Puls
      const step = Math.max(5, Math.ceil(T1 / 700)), X = { step, n: 0, t: [], d: [], v: [], hr: P.length > 20 ? [] : null }; let bi = 0, pi = 0, dd = 0;
      for (let t = step; t <= T1 + step; t += step) {
        const te = Math.min(t, T1); while (bi < ak.length && ak[bi].von + ak[bi].s <= te - step / 2) { dd += pool; bi++; } const b = ak[bi], drin = b && te - step / 2 >= b.von && te - step / 2 < b.von + b.s;
        X.t.push(Math.round(te)); X.v.push(drin ? r1(pool / b.s, 2) : 0); X.d.push(Math.round(dd + (drin ? ((te - step / 2 - b.von) / b.s) * pool : 0)));
        if (X.hr) { let s = 0, n = 0; while (pi < P.length && P[pi][0] <= te) { if (P[pi][0] > te - step) { s += P[pi][1]; n++; } pi++; } X.hr.push(n ? Math.round(s / n) : null); }
        X.n++; if (te >= T1) break;
      }
      const text = SZ.length ? (SZ.length <= 2 ? SZ.map((x) => x.text).join(' + ') : SZ.slice().sort((a, b) => b.n * b.m - a.n * a.m)[0].text + ' und ' + (SZ.length - 1) + ' weitere') : frei.length ? frei.map((i) => wert[i].m).join('–') + ' m' : wert.length === 1 ? streckeWort(mm) + ' am Stück' : wert.length + ' Stücke';
      const STI = ['kraul', 'ruecken', 'brust', 'delfin', 'technik', 'gemischt', 'lagen'];
      return { ganz, ab: { art: SZ.length || frei.length ? 'intervalle' : 'gleichmaessig', text, saetze: SZ, teile, quelle: 'bahn' }, be: Object.keys(be).length ? be : null, bahnen: ak.slice(0, 600).map((b) => [Math.round(b.von), r1(b.s, 1), b.zuege || 0, Math.max(0, STI.indexOf(b.stil || 'kraul'))]), becken: pool, x: X };
    }

    /* Die Intervalle einer Einheit in Kurzform – klein genug für die Liste aller Einheiten, damit sich gleiche Einheiten über Monate
       vergleichen lassen. s: je Satz { t Text, n, s Dauer, m Meter, w Wert (Laufen s/km, Rad Watt, Schwimmen s/100 m), g 1 = steigungsbereinigt,
       cv Streuung %, tr Trend erstes zu letztem Drittel % (+ = schneller, stärker), hf, hfx mittlere Spitze, ps Pause s, er Erholung in 60 s }
       arb: Sekunden Belastung · rot: Sekunden ab 90 % HFmax · uv2: Sekunden über der zweiten Schwelle (beides in der ganzen Einheit) */
    const intWert = (t, sport, berg) => (sport === 'rad' ? t.w : sport === 'schwimm' ? t.p100 : berg && t.gp ? t.gp : t.p);
    // Hügel: das Tempo auf der Uhr sagt dort wenig. Entscheidend ist die Steigung selbst – Garmins steigungsbereinigtes Tempo hinkt bei kurzen Abschnitten auch auf der flachen Bahn einige Prozent hinterher
    const berghoch = (L) => L.length > 0 && L.every((t) => t.gp && t.p && t.st != null) && Math.abs(med(L.map((t) => t.st))) >= 2 && med(L.map((t) => Math.abs(t.gp / t.p - 1))) > 0.03;
    function ivKurz(V, sport, a) {
      const AB = V && intervall.alsBlock(V.ab, sport, a); if (!AB || !Array.isArray(AB.teile)) return null; const I = AB.teile.filter((t) => t.typ === 'int' || t.typ === 'block'); if (!I.length || (AB.art !== 'intervalle' && AB.art !== 'bloecke')) return null;
      const mi = (L) => L.reduce((s, x) => s + x, 0) / L.length, gr = new Map(); I.forEach((t) => { const k = t.satz == null ? 'f' : t.satz; if (!gr.has(k)) gr.set(k, []); gr.get(k).push(t); });
      const S = []; gr.forEach((L, k) => {
        const berg = sport === 'lauf' && berghoch(L), W = L.map((t) => intWert(t, sport, berg)); if (W.some((x) => !(x > 0))) return;
        const bf = k === 'f' ? intervall.bau(L, W, sport) : null, Y = bf ? bf.W : W, my = mi(Y), m = mi(W), n3 = Math.max(1, Math.round(W.length / 3)), a = mi(Y.slice(0, n3)), e = mi(Y.slice(-n3)), sz = k === 'f' ? null : (AB.saetze || [])[k], x = { t: sz ? sz.text : bf ? bf.text : k === 'f' && sport === 'schwimm' && gr.size === 1 && AB.text ? String(AB.text).slice(0, 60) : intervall.freiText(L), n: L.length, s: Math.round(med(L.map((t) => t.s))), w: r1(m, sport === 'rad' ? 0 : 1) };
        if (berg) x.g = 1; if (L.every((t) => t.m > 0)) x.m = Math.round(med(L.map((t) => t.m)));
        if (L.length >= 2) { x.cv = r1((100 * Math.sqrt(mi(Y.map((y) => (y - my) ** 2)))) / my, 1); x.tr = r1(sport === 'rad' ? (100 * (e - a)) / a : (100 * (a - e)) / a, 1); }
        if (L.every((t) => t.hf)) { x.hf = Math.round(mi(L.map((t) => t.hf))); x.hfx = Math.round(mi(L.map((t) => t.hfx || t.hf))); }
        const PS = L.slice(0, -1).map((t) => { const p = AB.teile[AB.teile.indexOf(t) + 1]; return p && p.typ === 'pause' ? p.bis - p.von : null; }).filter((y) => y != null); if (PS.length) x.ps = Math.round(med(PS));
        const ER = L.map((t) => t.er60).filter((y) => y != null); if (ER.length >= Math.max(1, L.length - 1) * 0.5) x.er = Math.round(mi(ER));
        S.push(x);
      });
      if (!S.length) return null; S.sort((x, y) => y.n * y.s - x.n * x.s); const o = { v: 2, a: AB.art === 'bloecke' ? 'b' : 'i', t: String((S.length === 1 && gr.has('f') && S[0].t) || AB.text || '').slice(0, 80), s: S.slice(0, 4), arb: Math.round(I.reduce((q, t) => q + t.s, 0)) };
      if (AB.quelle) o.q = AB.quelle; if (V.ganz && V.ganz.rot != null) o.rot = V.ganz.rot; if (V.ganz && V.ganz.uv2 != null) o.uv2 = V.ganz.uv2; return o;
    }

    /* Version 71: Messwerte je Stück, Anfang/Mitte/Ende, Erholung und die richtigen Namen – für den Server und für die Erkennung mit dem Plan im Browser */
    function serien(L, name, plus) { // gleich viele Wiederholungen, dann jeweils eine deutlich längere Pause
      if (L.length < 4 || !name.startsWith(L.length + ' × ')) return null; const P = L.slice(1).map((t, i) => t.von - L[i].bis), m = med(P), G = []; let a = 0; P.forEach((p, i) => { if (p >= Math.max(m * 2, m + plus)) { G.push(i + 1 - a); a = i + 1; } }); G.push(L.length - a);
      return G.length < 2 || G[0] < 2 || G.some((x) => x !== G[0]) ? null : { s: [G.length, G[0]], text: G.length + ' × (' + G[0] + ' × ' + name.slice((L.length + ' × ').length) + ')' };
    }
    function anreichern(R, S, O) {
      const teile = S.teile.map((t) => Object.assign({}, bereich(R, t.von, t.bis, O) || {}, t)), Z = (S.saetze || []).map((z) => Object.assign({}, z)); let text = S.text;
      teile.forEach((t, i) => { if (t.typ !== 'int' && t.typ !== 'block') return; const nach = teile[i + 1], dr = drittel(R, t, O), er = erholung60(R, t, nach ? nach.bis : R.t[R.n - 1]); if (dr) t.dr = dr; if (er != null) t.er60 = er; });
      if (S.art === 'intervalle' && Z.length) {
        const vom = (k) => teile.filter((t) => t.typ === 'int' && t.satz === k);
        if (S.quelle !== 'uhr') Z.forEach((z, k) => { // die Bezeichnung aus den geschärften Grenzen – vorher schwankten die Längen noch
          const L = vom(k); if (L.length < 2) return; const M = L.map((t) => t.m).filter((m) => m > 0), g = { idx: L, s: med(L.map((t) => t.s)), m: M.length === L.length ? med(M) : null, cvS: cv(L.map((t) => t.s)), cvM: M.length === L.length ? cv(M) : 9, rad: O.sport === 'rad' }, alt = z.text;
          z.text = satzText(g) + (L.every((t) => t.ww) ? ' Over-Under' : ''); z.s = Math.round(g.s); z.m = g.m ? Math.round(g.m) : null; z.n = L.length; if (alt && text.includes(alt)) text = text.replace(alt, z.text);
        });
        Z.forEach((z, k) => { // Serien: „2 × (10 × 30 s)“ – nach gleich vielen Wiederholungen folgt jeweils eine deutlich längere Pause
          const Q = serien(vom(k), z.text, 45); if (!Q) return; const alt = z.text; z.serien = Q.s; z.text = Q.text; if (text.includes(alt)) text = text.replace(alt, z.text);
        });
      }
      return { teile, saetze: Z, text };
    }
    /* Version 71: Der Plan kennt die Einheit – der Verlauf allein verrät sie nicht immer. Renntempo zwischen lockeren Stunden hebt sich nur um
       ein paar Prozent ab. Dann liegen die geplanten Zeiten auf der Aufzeichnung, um bis zu zehn Minuten verschoben, bis der Abstand zur
       Umgebung am größten ist. Nur für wenige lange Stücke, und nur, wenn sie sich abheben oder im Zielbereich liegen – sonst null. */
    function nachPlan(R, SOLL, sport, a) {
      const Sg = signal(R, sport), rad = sport === 'rad'; if (!Sg.x) return null; const T1 = R.t[R.n - 1], W = [];
      SOLL.forEach((z, k) => (z.fenster || []).forEach((f) => W.push({ von: f[0], bis: f[1], satz: k, ziel: z.ziel }))); W.sort((x, y) => x.von - y.von); if (!W.length || W.length > 6 || W.some((w) => w.bis - w.von < 300)) return null;
      const m = (ta, tb) => (tb - ta >= 60 && ta >= -1 && tb <= T1 + 60 ? mittelSignal(R, Sg.x, Math.max(0, ta), Math.min(T1, tb)) : null), ende = W[W.length - 1].bis; let best = null;
      for (let d = -600; d <= 600; d += 10) {
        if (W[0].von + d < 0 || ende + d > T1 + 120) continue; let s = 0, n = 0;
        W.forEach((w, i) => { const x = m(w.von + d, Math.min(T1, w.bis + d)), v0 = Math.max(i ? W[i - 1].bis + d : 0, w.von + d - 300), n1 = Math.min(i < W.length - 1 ? W[i + 1].von + d : T1, w.bis + d + 300), U = [m(v0, w.von + d), m(w.bis + d, n1)].filter((q) => q > 0); if (x > 0 && U.length) { s += x / Math.max(...U) - 1; n++; } });
        if (n && (!best || s / n > best.s + 1e-9)) best = { d, s: s / n };
      }
      if (!best) return null; const ftp = a && +a.ftp_ref_w, imZiel = W.filter((w) => { const x = m(w.von + best.d, Math.min(T1, w.bis + best.d)), z = w.ziel; if (!z || !(x > 0)) return false; const v = rad ? x : 1000 / x, f = z.art === 'ftp' ? (ftp > 0 ? ftp / 100 : 0) : z.art === 'hf' ? 0 : 1; return f > 0 && v >= z.von * f * 0.97 && v <= z.bis * f * 1.03; }).length;
      if (imZiel < W.length * 0.6 && best.s < 0.08) return null; // weder im Zielbereich noch klar abgehoben: dann bist du etwas anderes gefahren als geplant
      const EIN = rad ? 'Einfahren' : 'Einlaufen', AUS = rad ? 'Ausfahren' : 'Auslaufen', teile = [], push = (typ, von, bis, x) => { if (bis - von >= 5) teile.push(Object.assign({ typ, von: r1(von, 1), bis: r1(bis, 1) }, x)); }, je = SOLL.map(() => 0), F = W.map((w) => [Math.max(0, w.von + best.d), Math.min(T1, w.bis + best.d), w.satz]);
      push('ein', 0, F[0][0], { name: EIN }); F.forEach((f, i) => { const n = SOLL[f[2]].fenster.length, nr = ++je[f[2]]; push('int', f[0], f[1], { nr, satz: f[2], name: n > 1 ? 'Intervall ' + nr + ' von ' + n : 'Hauptteil' }); if (F[i + 1]) push('pause', f[1], F[i + 1][0], { nr: i + 1, name: 'Pause ' + (i + 1) }); }); push('aus', F[F.length - 1][1], T1, { name: AUS });
      const nutz = SOLL.map((z, k) => [z, k]).filter(([z]) => (z.fenster || []).length), neu = new Map(nutz.map(([, k], i) => [k, i])); teile.forEach((q) => { if (q.satz != null) q.satz = neu.get(q.satz); });
      const saetze = nutz.map(([z]) => ({ n: z.fenster.length, s: z.s, m: null, text: z.fenster.length > 1 ? z.fenster.length + ' × ' + zeitWort(z.s) : zeitWort(z.s) + ' am Stück' })), alle = saetze.reduce((s, z) => s + z.n, 0);
      return { art: alle > 1 ? 'intervalle' : 'bloecke', text: saetze.map((z) => z.text).join(' + '), teile, saetze, quelle: 'plan' };
    }
    /* S: gespeicherter Verlauf, SOLL: geplante Sätze (bibliothek.js, soll) → ein besserer Aufbau oder null, wenn der erkannte schon passt */
    function mitPlan(S, SOLL, O) {
      const R = reiheVonX(S), G = (SOLL || []).filter((z) => z.s >= 45); if (!R || !G.length || (S.ab && S.ab.quelle === 'uhr')) return null;
      const SO = G.flatMap((z) => new Array(Math.max(1, z.n)).fill(z.s)).sort((x, y) => y - x), D = (ab) => (ab && ['intervalle', 'bloecke'].includes(ab.art) ? ab.teile.filter((q) => q.typ === 'int' || q.typ === 'block').map((q) => q.bis - q.von).sort((x, y) => y - x) : []);
      const fern = (ab) => { const L = D(ab); if (!L.length) return 9; const k = Math.min(L.length, SO.length); let s = 0; for (let i = 0; i < k; i++) s += Math.abs(Math.log(L[i] / SO[i])); return Math.abs(L.length - SO.length) / SO.length + s / k; }; // wie weit der erkannte Aufbau vom geplanten entfernt ist: Zahl und Länge der Stücke
      const ist = fern(S.ab); if (ist <= 0.3) return null; let best = null; const pruef = (ab) => { const d = fern(ab); if (d <= 0.35 && d < ist - 0.15 && (!best || d < best.d)) best = { d, ab }; }, gross = G.slice().sort((x, y) => y.n * y.s - x.n * x.s)[0];
      try { pruef(struktur(R, { sport: O.sport, hinweis: { n: SO.length, s: gross.s } })); } catch (e) { /* dann die geplanten Zeiten */ }
      if (!best && !(S.ab && S.ab.art === 'intervalle')) { try { pruef(nachPlan(R, G, O.sport, O.a)); } catch (e) { /* bleibt, wie erkannt */ } } // klare Intervalle, nur andere als geplant: die gelten
      if (!best) return null; const F = anreichern(R, best.ab, { sport: O.sport, hfmax: O.a && O.a.hf_max, vt2: O.a && O.a.vt2_hf }); return Object.assign({}, best.ab, { text: F.text, saetze: F.saetze, teile: F.teile });
    }
    /* ---------- Alles zusammen: eine Einheit auswerten (Server) ----------
       det: Garmins „activity details“ · o: { sport: 'lauf' | 'rad', elev_m, elev_ab (Garmins Höhenmeter), hinweis, ftp, korr: [von, bis] (Rennkorridor als Anteil der FTP), vt1, vt2 (Puls) }
       → { ganz, km, ab: { art, text, saetze, teile }, an, st, er, tb, x, kurs, bal, atm, lst } – oder null ohne brauchbaren Verlauf */
    function auswerten(det, o) {
      o = o || {}; const R = reiheAus(det); if (!R || !R.t || R.t[R.n - 1] - (R.t0 || 0) < 300) return null;
      const sport = o.sport === 'rad' ? 'rad' : 'lauf', O = { sport, hfmax: o.hfmax, vt2: o.vt2 };
      if (R.el) { const G0 = bereich(R, 0, Infinity, O); if (G0 && G0.auf >= 15 && o.elev_m >= 15) R.hf = Math.max(0.5, Math.min(1.6, o.elev_m / G0.auf)); if (G0 && G0.ab >= 15 && o.elev_ab >= 15) R.hfab = Math.max(0.5, Math.min(1.6, o.elev_ab / G0.ab)); }
      const ganz = bereich(R, 0, Infinity, O), D = R.d ? R.d[R.n - 1] - (R.d0 || 0) : 0;
      const km = D > 300 ? kilometer(R, sport === 'rad' ? (D > 30000 ? 5000 : 1000) : 1000, O) : [];
      let S = null; if (o.uhr) { try { S = ausUhr(R, o.uhr, sport, o.hart); } catch (e) { S = null; } } // Version 71: die Runden des Workouts zuerst
      if (!S) {
        let Q = null; if (o.uhr) { try { Q = ausRunden(R, o.uhr, sport, o.hart); } catch (e) { Q = null; } } // dann Runden ohne Rolle, sonst der Verlauf selbst
        try { S = struktur(R, { sport, hinweis: o.hinweis }); } catch (e) { S = null; }
        const IS = S && S.art === 'intervalle' ? S.teile.filter((t) => t.typ === 'int') : [];
        const QS = Q ? Q.teile.filter((q) => q.typ === 'int') : [], grobe = QS.some((q) => !q.ww && IS.filter((t) => t.von >= q.von - 10 && t.bis <= q.bis + 10).length >= 2); // stecken in einer Runde mehrere Intervalle, war sie nur eine grobe Markierung
        const fehlt = IS.length > QS.length && IS.some((t) => t.bis - t.von >= 45 && !QS.some((q) => Math.min(q.bis, t.bis) - Math.max(q.von, t.von) >= 0.5 * (t.bis - t.von))); // die Taste nur bei den ersten gedrückt: dann gilt der Verlauf
        if (Q && !grobe && !fehlt) S = Q;
        else if (S && o.uhr && S.art === 'intervalle') { try { S = anRunden(R, o.uhr, S); } catch (e) { /* bleibt, wie erkannt */ } }
      }
      const F = S ? anreichern(R, S, O) : null, teile = F ? F.teile : []; if (F) { S.text = F.text; S.saetze = F.saetze; }
      const an = anstiege(R, O).map((a) => Object.assign({}, bereich(R, a.von, a.bis, O) || {}, a));
      const out = { ganz, km, kmSchritt: sport === 'rad' && D > 30000 ? 5 : 1, ab: S ? Object.assign({ art: S.art, text: S.text, saetze: S.saetze || [], teile }, S.quelle ? { quelle: S.quelle } : {}, S.name ? { name: S.name } : {}) : null, an, st: steigungsProfil(R, O), x: verdichten(R) };
      if (R.hf) out.x.hf = r1(R.hf, 3); if (R.hfab) out.x.hfab = r1(R.hfab, 3);
      if (sport === 'lauf') { out.er = ermuedung(R); out.tb = tempoTabelle(R); try { const X = schnellste(R); out.be = X && X.be; if (X && X.bh) out.bh = X.bh; } catch (e) { out.be = null; } }
      // Version 65: Richtungen der Strecke (für den Wind), Balance, Atmung, Leistungszonen und Rennkorridor
      const versuch = (fn) => { try { return fn(); } catch (e) { return null; } };
      const kurs = versuch(() => kursAus(R)), bal = versuch(() => balanceAus(R, O)), atm = versuch(() => atemAus(R, o)), lst = sport === 'rad' ? versuch(() => leistungAus(R, o)) : null;
      const sg = versuch(() => ruhigeStuecke(R, sport)); if (sg) out.sg = sg; // Version 71
      if (kurs) out.kurs = kurs; if (bal) out.bal = bal; if (atm) out.atm = atm; if (lst) out.lst = lst;
      return out;
    }
    /* ---------- Erkenntnisse: was eine Einheit zeigt – in Worten, mit Zahlen und einem Tipp ----------
       S: Verlauf der Einheit (Auswertung 4) · c: { sport: 'lauf' | 'rad', a: Athletenwerte, C: Auswertung der Einheit,
       ziele: [{ name, pace }] (Zieltempi aus deinen Zielzeiten), fokus: Kennung deines Technik-Schwerpunkts }
       → [{ id, prio, ton: 'gut' | 'hinweis' | 'achtung' | 'neutral', titel, text, tipp, quelle, beleg, von, bis }], das Wichtigste zuerst.
       Jede Zahl steht im Verlauf; nichts wird geschätzt, was die Uhr nicht gemessen hat. */
    const mmss = (s) => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const dez = (x, n) => (+x).toFixed(n == null ? 1 : n).replace('.', ',');
    const mittel = (v) => v.reduce((s, x) => s + x, 0) / v.length;
    const kmWort = (m) => (m >= 1000 ? dez(m / 1000, m >= 10000 ? 0 : 1) + ' km' : Math.round(m / 10) * 10 + ' m');
    const dauerWort = (s) => (s < 90 ? Math.round(s) + ' s' : mmss(s) + ' min'); // im Text: 19:18 min statt 19,3 min
    const reiheVonX = (S) => (S && S.x && S.x.t && S.x.t.length > 5 ? Object.assign({ t0: 0, d0: 0 }, S.x) : null);
    // Ein Tempo einordnen: gegen deine Zieltempi (± 4 %) und gegen deine Schwellen – als Satz (beginnt mit Leerzeichen) oder ''
    const tempoZiel = (p, ziele) => { let b = null; (ziele || []).forEach((z) => { const d = Math.abs(z.pace / p - 1); if (z.pace > 0 && d <= 0.04 && (!b || d < b.d)) b = { z, d }; }); return b ? b.z : null; };
    const tempoZielSatz = (p, ziele) => { const z = tempoZiel(p, ziele); if (!z) return ''; const d = Math.round(p - z.pace); return Math.abs(d) <= 2 ? ' Das ist dein Zieltempo für ' + z.name + ' (' + mmss(z.pace) + ' /km).' : ' Dein Zieltempo für ' + z.name + ' ist ' + mmss(z.pace) + ' /km – du warst ' + Math.abs(d) + ' Sekunden pro Kilometer ' + (d < 0 ? 'schneller' : 'langsamer') + '.'; };
    const tempoSchwellenSatz = (p, a) => (!a || !(+a.vt1_pace_s_km > 0) || !(+a.vt2_pace_s_km > 0) ? '' : p <= a.vt2_pace_s_km ? ' Schneller als dein Schwellentempo (' + mmss(a.vt2_pace_s_km) + ' /km).' : p < a.vt1_pace_s_km ? ' Zwischen deinen beiden Schwellen (' + mmss(a.vt2_pace_s_km) + ' und ' + mmss(a.vt1_pace_s_km) + ' /km).' : ' Im lockeren Bereich (langsamer als ' + mmss(a.vt1_pace_s_km) + ' /km).');
    function erkenntnisse(S, c) {
      c = c || {}; const out = [], a = c.a || {}, C = c.C || {}, lauf = c.sport !== 'rad', G = S && S.ganz; if (!S || !G) return out;
      const AB = S.ab || { art: 'gleichmaessig', teile: [], saetze: [] }, T = AB.teile || [], tp = (p) => mmss(p) + ' /km';
      const add = (o) => { if (o && o.titel && o.text) out.push(Object.assign({ ton: 'neutral', prio: 5, tipp: '', quelle: '', beleg: '' }, o)); };
      const kg = +a.gewicht_ref_kg > 30 ? +a.gewicht_ref_kg : null, ftp = +a.ftp_ref_w > 50 ? +a.ftp_ref_w : null, wert = (t) => (lauf ? t.p : t.w);
      const wkg = (w) => (kg ? dez(w / kg, 2) + ' W/kg bei ' + dez(kg, 0) + ' kg' : '');
      const zielNah = (p) => tempoZiel(p, c.ziele), zielSatz = (p) => tempoZielSatz(p, c.ziele), schwellenSatz = (p) => tempoSchwellenSatz(p, a);
      const ftpSatz = (w) => (ftp ? ' Das sind ' + Math.round((100 * w) / ftp) + ' % deiner FTP (' + ftp + ' W).' : '');

      /* 1 · Intervalle: gleichmäßig? eingeteilt? Puls und Erholung in den Pausen · Technik im schnellen Tempo */
      if (AB.art === 'intervalle') {
        const I = T.filter((t) => t.typ === 'int'), ein = T.find((t) => t.typ === 'ein');
        (AB.saetze || []).forEach((sz, k) => {
          const R = I.filter((t) => t.satz === k), W = R.map(wert); if (R.length < 3 || W.some((x) => !(x > 0))) return;
          const m = mittel(W), streu = (100 * Math.sqrt(mittel(W.map((x) => (x - m) ** 2)))) / m, n3 = Math.max(1, Math.round(W.length / 3));
          const a3 = mittel(W.slice(0, n3)), e3 = mittel(W.slice(-n3)), trend = lauf ? (100 * (a3 - e3)) / a3 : (100 * (e3 - a3)) / a3; // > 0: zum Ende schneller (Rad: stärker)
          const best = lauf ? Math.min(...W) : Math.max(...W), schwach = lauf ? Math.max(...W) : Math.min(...W);
          const zahlen = lauf ? 'Im Schnitt ' + tp(m) + ' – der schnellste ' + mmss(best) + ', der langsamste ' + mmss(schwach) + '.' : 'Im Schnitt ' + Math.round(m) + ' W – der stärkste ' + Math.round(best) + ', der schwächste ' + Math.round(schwach) + ' W.';
          const gang = trend >= 1 ? ' Das letzte Drittel war ' + dez(trend) + ' % ' + (lauf ? 'schneller' : 'stärker') + ' als das erste – gut eingeteilt.' : trend <= -2 ? ' Das letzte Drittel war ' + dez(-trend) + ' % ' + (lauf ? 'langsamer' : 'schwächer') + ' als das erste – der Anfang war zu schnell.' : ' Vom ersten bis zum letzten gehalten.';
          add({ id: 'iv' + k, prio: 1, ton: trend <= -3 ? 'achtung' : trend <= -2 || streu > 3 ? 'hinweis' : 'gut',
            titel: sz.text + ': ' + (trend <= -2 ? 'zum Ende ' + (lauf ? 'langsamer' : 'schwächer') : streu <= 1.5 ? 'sehr gleichmäßig' : streu <= 3 ? 'gleichmäßig' : 'ungleichmäßig'),
            text: zahlen + gang + (lauf ? zielSatz(m) || schwellenSatz(m) : ftpSatz(m)),
            tipp: trend <= -2 ? 'Geh die ersten zwei Wiederholungen ' + (lauf ? '2–3 Sekunden pro Kilometer' : '5–10 Watt') + ' ruhiger an. Ziel: Die letzte ist so schnell wie die erste.' : streu > 3 ? 'Such dir ein Tempo, das du bei jeder Wiederholung triffst. Gleichmäßig bringt mehr als ein schneller Ausreißer.' : '',
            von: R[0].von, bis: R[R.length - 1].bis });
          if (sz.s >= 45 && R.every((t) => t.hfx && t.hfe)) { // Puls: Spitze je Abschnitt, Erholung in den Pausen (unter 45 s hinkt der Puls zu weit hinterher)
            const P = [], vt2 = +a.vt2_hf > 80 ? +a.vt2_hf : null;
            R.forEach((t, i) => { const nx = R[i + 1]; if (!nx) return; const p = T.find((q) => q.typ === 'pause' && q.von >= t.bis - 1 && q.bis <= nx.von + 1 && q.hfe); if (p) P.push({ fall: t.hfe - p.hfe, s: p.s }); });
            let text = 'Dein höchster Puls stieg vom ersten zum letzten Abschnitt von ' + R[0].hfx + ' auf ' + R[R.length - 1].hfx + '.', ton = 'neutral', tipp = '';
            if (vt2) { const ueber = R.filter((t) => t.hfx >= vt2).length; text += ueber ? ' In ' + ueber + ' von ' + R.length + ' lag er über deiner zweiten Schwelle (' + vt2 + ').' : ' Er blieb unter deiner zweiten Schwelle (' + vt2 + ').'; }
            if (P.length >= 2) {
              const f1 = P[0].fall, fn = P[P.length - 1].fall;
              text += ' In den Pausen (im Schnitt ' + dauerWort(med(P.map((p) => p.s))) + ') fiel er zuerst um ' + f1 + ', zuletzt um ' + fn + ' Schläge.';
              if (fn <= f1 - 8) { ton = 'hinweis'; text += ' Die Erholung wurde kleiner – so zeigt sich Ermüdung.'; tipp = 'Pausen nicht kürzen. Fällt dein Puls in der Pause von Woche zu Woche schneller, wächst deine Fitness.'; }
              else if (f1 > 0) tipp = 'Merk dir den Wert: Fällt dein Puls in der Pause von Woche zu Woche schneller, wächst deine Fitness.';
            }
            add({ id: 'ivhf' + k, prio: 3, ton, titel: 'Puls in den Intervallen', text, tipp, quelle: P.length >= 2 ? 'Daanen et al., Int J Sports Physiol Perform 2012' : '', beleg: P.length >= 2 ? 'teils' : '' });
          }
          if (lauf && k === 0 && ein && ein.kad && ein.s >= 240 && R.every((t) => t.kad)) { // Technik: schnell gegen locker
            const kadI = Math.round(mittel(R.map((t) => t.kad))), gctI = R.every((t) => t.gct) ? Math.round(mittel(R.map((t) => t.gct))) : null, slI = R.every((t) => t.sl) ? Math.round(mittel(R.map((t) => t.sl))) : null;
            add({ id: 'ivtech', prio: 4, titel: 'Technik im schnellen Tempo',
              text: 'In den Intervallen ' + kadI + ' Schritte pro Minute' + (gctI && ein.gct ? ' und ' + gctI + ' ms Bodenkontakt' : '') + ' – beim Einlaufen ' + ein.kad + (gctI && ein.gct ? ' und ' + ein.gct + ' ms' : '') + '.' + (slI && ein.sl ? ' Deine Schritte wurden ' + (slI - ein.sl) + ' cm länger.' : ''),
              tipp: c.fokus === 'frequenz' && kadI - ein.kad >= 6 ? 'Die hohe Frequenz kann dein Körper also. Im lockeren Tempo fehlt sie nur als Gewohnheit – dort übst du sie.' : '' });
          }
        });
        if (!(AB.saetze || []).length && I.length >= 2 && I.every((t) => wert(t) > 0)) { // unregelmäßig (Pyramide, Fahrtspiel): die Abschnitte im Überblick
          const W = I.map(wert), m = mittel(W), s = I.reduce((q, t) => q + t.s, 0), bf = intervall.bau(I, W, lauf ? 'lauf' : 'rad');
          add({ id: 'ivfrei', prio: 1, ton: 'gut', titel: (bf ? bf.text : I.length + ' schnelle Abschnitte') + ', zusammen ' + dauerWort(s),
            text: (lauf ? 'Im Schnitt ' + tp(m) + ' – zwischen ' + mmss(Math.min(...W)) + ' und ' + mmss(Math.max(...W)) + '.' + (zielSatz(m) || schwellenSatz(m)) : 'Im Schnitt ' + Math.round(m) + ' W – zwischen ' + Math.round(Math.min(...W)) + ' und ' + Math.round(Math.max(...W)) + ' W.' + ftpSatz(m)), von: I[0].von, bis: I[I.length - 1].bis });
        }
      }
      /* 2 · Tempoblöcke und schnelles Ende */
      if (AB.art === 'bloecke') {
        T.filter((t) => t.typ === 'block').forEach((b, i) => {
          if (!(wert(b) > 0)) return; const j = T.indexOf(b), vor = T[j - 1] && wert(T[j - 1]) > 0 ? T[j - 1] : T.find((t) => t.typ === 'haupt' && wert(t) > 0);
          let text = lauf ? kmWort(b.m) + ' in ' + tp(b.p) : b.w + ' W über ' + dauerWort(b.s);
          if (vor) text += lauf ? ' – ' + Math.abs(Math.round(vor.p - b.p)) + ' Sekunden pro Kilometer ' + (b.p < vor.p ? 'schneller' : 'langsamer') + ' als davor (' + tp(vor.p) + ').' : ' – davor ' + vor.w + ' W.'; else text += '.';
          if (vor && b.hf && vor.hf) text += ' Puls ' + vor.hf + ' → ' + b.hf + '.';
          if (lauf && vor && b.kad && vor.kad) text += ' Schrittfrequenz ' + vor.kad + ' → ' + b.kad + (b.gct && vor.gct ? ', Bodenkontakt ' + vor.gct + ' → ' + b.gct + ' ms' : '') + '.';
          text += lauf ? zielSatz(b.p) || schwellenSatz(b.p) : ftpSatz(b.w);
          add({ id: 'bl' + i, prio: 1, ton: 'gut', titel: b.name + ': ' + dauerWort(b.s) + (lauf ? ' in ' + tp(b.p) : ' mit ' + b.w + ' W'), text,
            tipp: lauf && zielNah(b.p) && /Ende/.test(b.name) ? 'So ein Ende übt, das Renntempo mit müden Beinen zu halten – das brauchst du in der zweiten Rennhälfte.' : '', von: b.von, bis: b.bis });
        });
      }
      /* 3 · Stufen: schneller geworden oder nachgelassen? */
      if (AB.art === 'stufen') {
        const L = T.filter((t) => wert(t) > 0 && t.s >= 120);
        if (L.length >= 2) {
          const e = L[0], l = L[L.length - 1], berg = lauf && e.gp && l.gp, we = lauf ? (berg ? e.gp : e.p) : e.w, wl = lauf ? (berg ? l.gp : l.p) : l.w, nach = lauf ? wl > we : wl < we;
          const dH = e.hf && l.hf ? l.hf - e.hf : null, steigt = L.every((x, i) => !i || (lauf ? (berg ? x.gp < L[i - 1].gp : x.p < L[i - 1].p) : x.w > L[i - 1].w));
          let text = lauf ? 'Die ersten ' + dauerWort(e.s) + ' in ' + tp(we) + ', die letzten ' + dauerWort(l.s) + ' in ' + tp(wl) + (berg ? ' (bergbereinigt)' : '') + ' – ' + Math.abs(Math.round(wl - we)) + ' Sekunden pro Kilometer ' + (nach ? 'langsamer' : 'schneller') + '.'
            : 'Die ersten ' + dauerWort(e.s) + ' mit ' + we + ' W, die letzten ' + dauerWort(l.s) + ' mit ' + wl + ' W.';
          if (dH != null) text += dH >= 3 ? ' Der Puls stieg dabei von ' + e.hf + ' auf ' + l.hf + '.' : dH <= -3 ? ' Der Puls fiel von ' + e.hf + ' auf ' + l.hf + '.' : ' Der Puls blieb bei rund ' + l.hf + '.';
          if (nach && (dH == null || dH >= -2)) add({ id: 'stufen', prio: 1, ton: 'hinweis', titel: 'Zu schnell begonnen', text: text + ' Langsamer bei gleichem oder höherem Puls heißt: Das Anfangstempo war heute nicht zu halten – oder es wurde wärmer, hügeliger oder windiger.',
            tipp: lauf ? 'Lauf die ersten 10 Minuten bewusst 10–15 Sekunden pro Kilometer ruhiger. Gleichmäßig kostet bei gleicher Zeit weniger Kraft.' : 'Fahr die ersten 15 Minuten bewusst 10–15 Watt unter deinem Ziel. Gleichmäßig kostet bei gleicher Zeit weniger Kraft.', von: e.von, bis: l.bis });
          else if (nach) add({ id: 'stufen', prio: 2, titel: 'Zum Ende herausgenommen', text: text + ' Der Puls ging mit – du hast bewusst locker gemacht.', von: e.von, bis: l.bis });
          else if (steigt) add({ id: 'stufen', prio: 1, ton: 'gut', titel: lauf ? 'Von Stufe zu Stufe schneller' : 'Von Stufe zu Stufe stärker', text: text + (lauf ? zielSatz(wl) || schwellenSatz(wl) : ftpSatz(wl)), von: e.von, bis: l.bis });
        }
      }
      /* 4 · Gleichmäßige Einheit: zweite gegen erste Hälfte (ohne die ersten 5 Minuten), Puls-Drift, Kilometer */
      const X = reiheVonX(S), T1 = X ? X.t[X.n - 1] : 0, O = { sport: lauf ? 'lauf' : 'rad' };
      if (X && AB.art === 'gleichmaessig' && T1 >= 1800) {
        const m0 = 300 + (T1 - 300) / 2, H1 = bereich(X, 300, m0, O), H2 = bereich(X, m0, T1, O);
        const ok = H1 && H2 && H1.hf && H2.hf && (lauf ? H1.m > 500 && H2.m > 500 : H1.w > 0 && H2.w > 0);
        if (ok) {
          const berg = lauf && H1.gp && H2.gp, x1 = lauf ? (berg ? 1000 / H1.gp : H1.m / H1.s) : H1.w, x2 = lauf ? (berg ? 1000 / H2.gp : H2.m / H2.s) : H2.w;
          const drift = (100 * (x1 / H1.hf - x2 / H2.hf)) / (x1 / H1.hf), dH = H2.hf - H1.hf;
          const dP = lauf ? Math.round((berg ? H2.gp : H2.p) - (berg ? H1.gp : H1.p)) : H2.w - H1.w;
          const tempo = lauf ? (Math.abs(dP) < 2 ? 'gleich schnell' : Math.abs(dP) + ' Sekunden pro Kilometer ' + (dP < 0 ? 'schneller' : 'langsamer')) : Math.abs(dP) < 3 ? 'mit gleicher Leistung' : Math.abs(dP) + ' W ' + (dP > 0 ? 'mehr' : 'weniger');
          add({ id: 'haelften', prio: 2, ton: drift >= 8 ? 'achtung' : drift >= 5 ? 'hinweis' : 'gut', titel: drift < 5 ? 'Puls bleibt stabil' : drift < 8 ? 'Puls driftet leicht' : 'Puls driftet deutlich',
            text: 'Zweite Hälfte ' + tempo + (berg ? ' (bergbereinigt)' : '') + ' bei ' + (Math.abs(dH) < 2 ? 'gleichem Puls' : Math.abs(dH) + ' Schlägen ' + (dH > 0 ? 'mehr' : 'weniger')) + ' (' + H1.hf + ' → ' + H2.hf + '). ' + (drift <= 0 ? 'Keine Puls-Drift' : 'Puls-Drift ' + dez(drift) + ' %') + (drift < 5 ? ' – deine Ausdauer trägt diese Dauer.' : drift < 8 ? ' – etwas erhöht.' : ' – hoch.'),
            tipp: drift >= 5 ? 'Hohe Drift im lockeren Tempo heißt: Die Grundlage reicht für diese Dauer noch nicht – oder es war warm oder du hast zu wenig getrunken. Lange lockere Einheiten unter der ersten Schwelle drücken sie über Wochen.' : '',
            quelle: 'Friel, The Triathlete’s Training Bible 2016', beleg: 'kaum' });
        }
        const K = lauf ? (S.km || []).filter((k) => !k.teil && (k.gp || k.p) > 0) : [];
        if (K.length >= 4) {
          const berg = K.every((k) => k.gp), W = K.map((k) => (berg ? k.gp : k.p)), m = mittel(W), streu = (100 * Math.sqrt(mittel(W.map((x) => (x - m) ** 2)))) / m, iMin = W.indexOf(Math.min(...W)), iMax = W.indexOf(Math.max(...W));
          add({ id: 'km', prio: 6, ton: streu <= 4 ? 'gut' : 'neutral', titel: 'Kilometer zwischen ' + mmss(W[iMin]) + ' und ' + mmss(W[iMax]),
            text: (streu <= 2 ? 'Sehr gleichmäßig' : streu <= 4 ? 'Gleichmäßig' : 'Wechselhaft') + ' gelaufen – Streuung ' + dez(streu) + ' %' + (berg ? ' (bergbereinigt)' : '') + '. Der schnellste war Kilometer ' + K[iMin].nr + ', der langsamste Kilometer ' + K[iMax].nr + '.', von: K[iMin].von, bis: K[iMin].bis });
        }
      }
      /* 5 · Technik unter Ermüdung: letztes gegen erstes Drittel bei gleichem Tempo */
      const er = lauf ? S.er : null;
      if (er && (er.gct || er.kad)) {
        const teil = [], d = (k) => (er[k] ? er[k].e - er[k].a : null), dg = d('gct'), dk = d('kad'), dv = d('vo');
        if (er.gct) teil.push('Bodenkontakt ' + er.gct.a + ' → ' + er.gct.e + ' ms'); if (er.kad) teil.push('Schrittfrequenz ' + Math.round(er.kad.a) + ' → ' + Math.round(er.kad.e));
        if (er.vo) teil.push('Auf und ab ' + dez(er.vo.a) + ' → ' + dez(er.vo.e) + ' cm'); if (er.hf) teil.push('Puls ' + er.hf.a + ' → ' + er.hf.e);
        const nach = (dg != null && dg >= 6) || (dk != null && dk <= -2) || (dv != null && dv >= 0.4);
        add({ id: 'ermuedung', prio: nach ? 2 : 5, ton: nach ? 'hinweis' : 'gut', titel: nach ? 'Technik lässt zum Ende nach' : 'Technik bis zum Ende stabil',
          text: 'Erstes gegen letztes Drittel bei gleichem Tempo (' + tp(er.p) + '): ' + teil.join(', ') + '.' + (nach ? ' Mit müden Beinen bleibt der Fuß länger am Boden – jeder Schritt kostet dann mehr.' : ''),
          tipp: nach ? 'Ab der Hälfte alle 10 Minuten kurz auf schnelle, leichte Schritte achten. Dazu Kraft für Waden und Hüfte: Schweres Krafttraining verbessert die Laufökonomie.' : '',
          quelle: nach ? 'Llanos-Lagos et al., Sports Med 2024' : '', beleg: nach ? 'gut' : '' });
      }
      /* 6 · Steigung: bergauf gegen flach (steigungsbereinigtes Tempo, Puls, Watt), bergab, der größte Anstieg */
      const ST = S.st || [], flach = ST.find((x) => x.k === 2), hoch = ST.filter((x) => x.k > 2), runter = ST.filter((x) => x.k < 2);
      const gew = (L, k) => { const Q = L.filter((x) => x[k] != null), w = Q.reduce((s, x) => s + x.s, 0); return w ? Q.reduce((s, x) => s + x[k] * x.s, 0) / w : null; }, sek = (L) => L.reduce((s, x) => s + x.s, 0);
      if (flach && sek(hoch) >= Math.max(300, 0.08 * G.s)) { // nur wenn es wirklich Anstiege gab – Brücken und Rampen zählen nicht
        const hf = gew(hoch, 'hf'), w = gew(hoch, 'w'), locker = C.typ === 'locker' || C.typ === 'gemischt' || C.typ === 'grauzone', viel = sek(hoch) >= 0.15 * G.s;
        if (lauf && flach.gp && gew(hoch, 'gp')) {
          const g = gew(hoch, 'gp'), d = (100 * (flach.gp - g)) / flach.gp, haerter = d >= 4 && (hf == null || !flach.hf || hf - flach.hf >= 3);
          if (haerter || d <= -4 || viel) add({ id: 'bergauf', prio: haerter && locker ? 2 : 4, ton: haerter ? (locker ? 'hinweis' : 'neutral') : 'gut', titel: haerter ? 'Bergauf läufst du härter als im Flachen' : d <= -4 ? 'Bergauf nimmst du Tempo heraus' : 'Bergauf und flach gleich dosiert',
            text: 'Bergauf (' + dauerWort(sek(hoch)) + ') bergbereinigt ' + tp(g) + ', im Flachen ' + tp(flach.gp) + '.' + (hf && flach.hf ? ' Puls ' + Math.round(hf) + ' gegen ' + flach.hf + '.' : '') + (w && flach.w ? ' Leistung ' + Math.round(w) + ' gegen ' + flach.w + ' W' + (kg ? ' (' + dez(w / kg, 2) + ' gegen ' + dez(flach.w / kg, 2) + ' W/kg bei ' + dez(kg, 0) + ' kg)' : '') + '.' : ''),
            tipp: haerter && locker ? 'In lockeren und langen Läufen bergauf Tempo herausnehmen und den Puls halten. Wer bergauf überzieht, läuft danach im Flachen noch über eine Minute langsamer.' : '',
            quelle: haerter && locker ? 'Townshend et al., Med Sci Sports Exerc 2010' : '', beleg: haerter && locker ? 'teils' : '' });
        } else if (!lauf && flach.w && w) {
          const f = w / flach.w, drueber = f >= 1.15 && T1 >= 5400;
          if (drueber || viel) add({ id: 'bergauf', prio: drueber ? 2 : 4, ton: drueber ? 'hinweis' : 'neutral', titel: 'Bergauf ' + Math.round(w) + ' W, im Flachen ' + flach.w + ' W',
            text: 'Bergauf (' + dauerWort(sek(hoch)) + ') trittst du ' + Math.round((f - 1) * 100) + ' % ' + (f >= 1 ? 'mehr' : 'weniger') + ' als im Flachen.' + (ftp ? ' Das sind ' + Math.round((100 * w) / ftp) + ' und ' + Math.round((100 * flach.w) / ftp) + ' % deiner FTP.' : '') + (hf && flach.hf ? ' Puls ' + Math.round(hf) + ' gegen ' + flach.hf + '.' : ''),
            tipp: drueber ? 'Für lange Rennen: bergauf höchstens rund 8 % über deiner Zielleistung, bergab weitertreten. So bleibt die Belastung gleichmäßig – das spart Kraft für den Lauf.' : '' });
        }
      }
      if (lauf && flach && flach.sl && flach.kad && sek(runter) >= 120) {
        const sl = gew(runter, 'sl'), kad = gew(runter, 'kad');
        if (sl && kad && sl - flach.sl >= 8 && kad <= flach.kad + 1) add({ id: 'bergab', prio: 4, ton: 'hinweis', titel: 'Bergab machst du lange Schritte',
          text: 'Bergab ' + Math.round(sl) + ' cm je Schritt bei ' + Math.round(kad) + ' Schritten pro Minute – im Flachen ' + flach.sl + ' cm bei ' + flach.kad + '.',
          tipp: 'Bergab lieber kürzere, schnellere Schritte. Bei höherer Schrittfrequenz sinkt die Last an Knie und Hüfte.', quelle: 'Heiderscheit et al., Med Sci Sports Exerc 2011', beleg: 'teils' });
      }
      const an = (S.an || []).slice().sort((x, y) => y.hm - x.hm)[0];
      if (an && an.s > 0) add({ id: 'anstieg', prio: 6, titel: 'Größter Anstieg: ' + an.hm + ' Höhenmeter',
        text: kmWort(an.m) + ' mit ' + dez(an.st) + ' % in ' + mmss(an.s) + ' min' + (lauf && an.p ? ' – ' + tp(an.p) : !lauf && an.kmh ? ' – ' + dez(an.kmh) + ' km/h' : '') + (an.w ? ', ' + an.w + ' W' + (kg ? ' (' + wkg(an.w) + ')' : '') : '') + (an.hf ? ', Puls ' + an.hf : '') + '. Das sind ' + Math.round((an.hm / an.s) * 3600) + ' Höhenmeter pro Stunde.', von: an.von, bis: an.bis });
      /* 7 · Laufleistung, Stehzeit, Gefühl gegen Messung, Schätzwerte der Uhr */
      if (lauf && G.w) add({ id: 'watt', prio: 7, titel: 'Laufleistung ' + G.w + ' W' + (kg ? ' · ' + dez(G.w / kg, 2) + ' W/kg' : ''),
        text: (kg ? 'Gerechnet mit ' + dez(kg, 0) + ' kg Referenzgewicht. ' : '') + 'Die Uhr schätzt die Leistung aus Tempo, Steigung, Wind und Laufstil. Vergleichbar ist sie nur mit deinen eigenen Läufen – nicht mit Rad-Watt und nicht mit anderen Geräten.' });
      if (lauf && G.steh >= 60 && G.m > 500 && G.s - G.steh > 300) add({ id: 'steh', prio: 7, titel: dauerWort(G.steh) + ' gestanden', text: 'Ampeln und Pausen laufen auf der Uhr mit. Ohne das Stehen lag dein Schnitt bei ' + tp(((G.s - G.steh) / G.m) * 1000) + '.' });
      if (C.rpe >= 7 && C.typ === 'locker') add({ id: 'gefuehl', prio: 2, ton: 'achtung', titel: 'Gefühlt hart, gemessen locker', text: 'Du hast die Einheit auf der Uhr mit ' + C.rpe + ' von 10 bewertet – der Puls lag fast nur im lockeren Bereich.',
        tipp: 'Fühlt sich Lockeres schwer an, steckt oft Müdigkeit, Hitze oder ein beginnender Infekt dahinter. Heute gut erholen. Fühlt es sich morgen wieder so an: einen Tag herausnehmen.' });
      else if (C.rpe && C.rpe <= 4 && C.typ === 'qualitaet') add({ id: 'gefuehl', prio: 6, ton: 'gut', titel: 'Hart gemessen, leicht gefühlt', text: 'Du hast die Einheit auf der Uhr mit ' + C.rpe + ' von 10 bewertet – gemessen war sie fordernd. Fällt dir Hartes leicht, passt die Form.' });
      if (G.temp >= 27) add({ id: 'warm', prio: 6, titel: 'Warm: im Schnitt ' + G.temp + ' °C', text: 'Bei Hitze steigt der Puls bei gleicher Leistung. Die Pulswerte von heute sagen deshalb wenig über deine Form.', tipp: lauf ? 'An heißen Tagen nach Puls statt nach Tempo laufen und früh trinken.' : 'An heißen Tagen die Leistung etwas zurücknehmen und früh trinken.' });
      if (C.erholpuls >= 5) add({ id: 'erholpuls', prio: 8, titel: 'Erholungspuls: ' + C.erholpuls + ' Schläge in 2 Minuten', text: 'So schnell fiel dein Puls nach dem Stoppen. Der Wert hängt davon ab, wie hart das Ende war – vergleiche ihn nur zwischen ähnlichen Einheiten.', quelle: 'Daanen et al., Int J Sports Physiol Perform 2012', beleg: 'teils' });
      if (G.sta && G.sta[1] <= 30) add({ id: 'stamina', prio: 8, titel: 'Stamina laut Uhr am Ende: ' + G.sta[1] + ' %', text: 'Garmin schätzt, wie viel Reserve du noch hattest – von ' + G.sta[0] + ' auf ' + G.sta[1] + ' %. Ein Schätzwert der Uhr, kein Messwert.' });
      return out.sort((x, y) => x.prio - y.prio);
    }
    /* Vorschläge für eigene Bereiche: was sich an dieser Einheit getrennt anzusehen lohnt → [{ id, name, von, bis }] */
    function bestesStueck(X, meter) { // der schnellste zusammenhängende Abschnitt dieser Länge
      if (!X.d) return null; let best = null;
      for (let j = 0; j < X.n; j++) { const d1 = X.d[j]; if (d1 == null || d1 < meter) continue; const ta = zeitBei(X, d1 - meter), s = X.t[j] - ta; if (s > 0 && (!best || s < best.s)) best = { von: ta, bis: X.t[j], s }; }
      return best;
    }
    function besteLeistung(X, sek) { // das stärkste Zeitfenster (Rad mit Leistungsmesser)
      if (!X.pw) return null; let best = null, a = 0, sum = 0, w = 0;
      for (let j = 0; j < X.n; j++) {
        const dt = Math.min(15, X.t[j] - (j ? X.t[j - 1] : 0)); if (X.pw[j] != null) { sum += X.pw[j] * dt; w += dt; }
        while (a < j && X.t[j] - X.t[a] > sek) { const d0 = Math.min(15, X.t[a + 1] - X.t[a]); if (X.pw[a + 1] != null) { sum -= X.pw[a + 1] * d0; w -= d0; } a++; }
        if (X.t[j] - X.t[a] >= sek * 0.97 && w >= sek * 0.8) { const m = sum / w; if (!best || m > best.w) best = { von: X.t[a], bis: X.t[j], w: m }; }
      }
      return best;
    }
    function vorschlaege(S, sport) {
      const X = reiheVonX(S), L = [], lauf = sport !== 'rad'; if (!X) return L;
      const T1 = X.t[X.n - 1], D = X.d ? X.d[X.n - 1] : 0, T = (S.ab && S.ab.teile) || [];
      const add = (id, name, von, bis) => { if (von != null && bis - von >= 30 && !L.some((x) => Math.abs(x.von - von) < 15 && Math.abs(x.bis - bis) < 15)) L.push({ id, name, von: Math.round(von), bis: Math.round(bis) }); };
      T.filter((t) => t.typ === 'block').forEach((t) => add('block' + t.nr, t.name, t.von, t.bis));
      const I = T.filter((t) => t.typ === 'int'), ein = T.find((t) => t.typ === 'ein'), aus = T.find((t) => t.typ === 'aus');
      if (I.length >= 2) add('int', 'Alle Intervalle', I[0].von, I[I.length - 1].bis);
      if ((ein || aus) && !I.length) add('haupt', lauf ? 'Ohne Ein- und Auslaufen' : 'Ohne Ein- und Ausfahren', ein ? ein.bis : 0, aus ? aus.von : T1);
      add('h2', 'Zweite Hälfte', T1 / 2, T1);
      if (lauf && D >= 6000) add('l2', 'Letzte 2 km', zeitBei(X, D - 2000), T1);
      if (lauf && D >= 16000) add('l5', 'Letzte 5 km', zeitBei(X, D - 5000), T1);
      if (!lauf && D >= 60000) add('l20', 'Letzte 20 km', zeitBei(X, D - 20000), T1);
      const an = (S.an || []).slice().sort((x, y) => y.hm - x.hm)[0]; if (an) add('an', 'Größter Anstieg', an.von, an.bis);
      if (lauf && D >= 3000) { const b = bestesStueck(X, 1000); if (b) add('kmx', 'Schnellster Kilometer', b.von, b.bis); }
      if (!lauf && T1 >= 2400) { const b = besteLeistung(X, 1200); if (b) add('p20', 'Beste 20 Minuten', b.von, b.bis); }
      return L.slice(0, 6);
    }
    return { glatt, bereich, kilometer, hoehe, distBei, zeitBei, indexBei, mittelDt, struktur, zweiGruppen, quant, med, steigungen, anstiege, steigungsProfil, tempoTabelle, ermuedung, verdichten, auswerten, tempoBei, reiheAus,
      kursAus, balanceAus, atemAus, leistungAus, PZ_GRENZEN, // Version 65
      ruhigeStuecke, ausUhr, ausRunden, kurzeWechsel, anreichern, nachPlan, mitPlan, anRunden, drittel, erholung60, schnellste, STUECK_M, streckeWort, cv, schwimmAus, SCHWIMM_M, ivKurz, intWert, berghoch, // Version 71
      erkenntnisse, vorschlaege, reiheVonX, bestesStueck, besteLeistung, mmss, dez, zeitWort, kmWort, tempoZiel, tempoZielSatz, tempoSchwellenSatz };
  })();
  /* ==== Version 62: Verlauf einer Einheit – Ende ==== */

  /* ==== Version 71: Intervalle – Anfang ====
     Nach jeder Einheit mit Intervallen vier Antworten, jede aus Messwerten:
       A  Richtig ausgeführt?   Vorgabe (Workout der Uhr, sonst Plan) gegen jede Wiederholung: Zielbereich, Umfang, Gleichmäßigkeit,
                                Einteilung, das Innere der Intervalle, Pausen, Erholung des Pulses
       B  Was hat es gebracht?  der Reiz: Art, harte Zeit, Minuten im roten Bereich, Trainingseffekt der Uhr
       C  VO2max und Schwelle   wo dein Wert steht, was sich in Wochen bewegt hat und ob die Dosis dafür reicht
       D  Entwicklung           dieselbe Art Intervalle in den Monaten davor, bei welchem Puls
     Eine einzelne Einheit macht niemanden messbar fitter – das steht so in der App. Ohne Darstellung. */
  const intervall = (function () {
    const V = verlauf, med = V.med, mmss = V.mmss, dez = V.dez, mi = (L) => L.reduce((s, x) => s + x, 0) / L.length, plus1 = (d, n) => plus(d, n);
    const min = (s) => (s < 90 ? Math.round(s) + ' s' : Math.abs(s - Math.round(s / 60) * 60) < 1.5 ? Math.round(s / 60) + ' min' : mmss(s) + ' min');
    const ART = {
      sprint: { name: 'Schnelligkeit', fuer: 'deine Schnelligkeit', dosis: null },
      anaerob: { name: 'Anaerob', fuer: 'deine Kraft über der Schwelle', dosis: [120, 360] },
      vo2: { name: 'VO2max', fuer: 'deine VO2max', dosis: [300, 900], quelle: 'Wen et al., J Sci Med Sport 2019' },
      schwelle: { name: 'Schwelle', fuer: 'deine Schwelle', dosis: [600, 1200], quelle: 'Seiler et al., Scand J Med Sci Sports 2013' },
      sweetspot: { name: 'Sweet Spot', fuer: 'Schwelle und Ausdauer', dosis: [1200, 2400], quelle: 'Allen & Coggan 2010' },
      tempo: { name: 'Tempo', fuer: 'dein Dauertempo', dosis: [1200, 2400], quelle: 'Seiler, IJSPP 2010' },
      renn: { name: 'Renntempo', fuer: 'dein Renntempo', dosis: [1200, 2400], quelle: 'Allen & Coggan 2010' },
      grundlage: { name: 'Grundlage', fuer: 'deine Grundlage', dosis: null },
    };
    const zahl = (x, lo, hi) => (x != null && isFinite(+x) && +x >= lo && +x <= hi ? +x : null);
    /* Welche Art Reiz ist ein Satz? w: Laufen s/km · Rad Watt · Schwimmen s/100 m, s: Dauer einer Wiederholung,
       x: { ps Pause, n, berg, hfx Pulsspitze } – gemessen an deiner Schwelle (VT2-Tempo, FTP, CSS) */
    function artVon(w, s, sport, a, x) {
      x = x || {}; if (!(w > 0)) return null; const dicht = s <= 75 && x.n >= 8 && x.ps != null && x.ps <= s * 1.3; // 30/15, 40/20: die kurzen Pausen halten den Sauerstoffverbrauch oben
      const oben = s >= 120 && s <= 330 && x.hfx && a.hf_max && x.hfx >= 0.93 * a.hf_max; // zwei bis fünf Minuten knapp über der Schwelle, aber der Puls fast am Anschlag: Das war ein VO2max-Reiz, auch wenn das Tempo am Ende einbrach
      if (sport === 'lauf') {
        if (x.berg && x.hfx && a.hf_max) return s <= 45 ? 'sprint' : x.hfx >= 0.9 * a.hf_max ? 'vo2' : a.vt2_hf && x.hfx >= a.vt2_hf - 3 ? 'schwelle' : 'tempo';
        const t = zahl(a.vt2_pace_s_km, 120, 600); if (!t) return null; const r = t / w;
        if (dicht && r >= 1) return 'vo2'; if (s <= 45 && r >= 1.06) return 'sprint'; if (oben && r >= 0.985) return 'vo2'; return r >= 1.03 ? 'vo2' : r >= 0.965 ? 'schwelle' : r >= 0.86 ? 'tempo' : 'grundlage';
      }
      if (sport === 'rad') {
        const f = zahl(a.ftp_ref_w, 50, 600); if (!f) return null; const r = w / f;
        if (dicht && r >= 1) return 'vo2'; if (s <= 40 && r >= 1.3) return 'sprint'; if (s <= 150 && r >= 1.2) return 'anaerob'; if (oben && r >= 1) return 'vo2';
        return r >= 1.055 ? 'vo2' : r >= 0.945 ? 'schwelle' : r >= 0.86 ? 'sweetspot' : r >= 0.76 ? 'tempo' : r >= 0.62 && s >= 600 ? 'renn' : 'grundlage';
      }
      const c = zahl(a.css_s_100m, 50, 240); if (!c) return null; const d = w - c;
      return d <= -6 && s <= 90 ? 'sprint' : d <= -2.5 ? 'vo2' : d <= 3 ? 'schwelle' : d <= 8 ? 'tempo' : 'grundlage';
    }
    const einheit = (sport) => (sport === 'rad' ? ' W' : sport === 'schwimm' ? ' /100 m' : ' /km');
    const wz = (v, sport) => (sport === 'rad' ? String(Math.round(v)) : mmss(v)), wt = (v, sport) => wz(v, sport) + einheit(sport);
    const besser = (sport) => (sport === 'rad' ? 1 : -1); // mehr Watt ist besser, weniger Sekunden auch
    /* Vorgabe eines Workout-Schritts in deine Einheit: Tempo, Watt oder Puls → { m: 'w' | 'hf', von, bis } */
    const PZ = [[0.45, 0.55], [0.56, 0.75], [0.76, 0.9], [0.91, 1.05], [1.06, 1.2], [1.21, 1.5], [1.5, 2.5]];
    function band(z, sport, a, hfz) {
      if (!z) return null; const f = zahl(a.ftp_ref_w, 50, 600), hx = zahl(a.hf_max, 120, 230);
      if (z.art === 'w0') return { m: 'w', von: z.von, bis: z.bis }; // schon in deiner Einheit (aus dem Plan)
      if (z.art === 'v' && sport !== 'rad' && z.von > 0) { const k = sport === 'schwimm' ? 100 : 1000; return { m: 'w', von: k / z.bis, bis: k / z.von }; }
      if (sport === 'rad' && z.art === 'w') return { m: 'w', von: z.von, bis: z.bis };
      if (sport === 'rad' && z.art === 'ftp' && f) return { m: 'w', von: (z.von * f) / 100, bis: (z.bis * f) / 100 };
      if (sport === 'rad' && z.art === 'w_zone' && f && PZ[z.zone - 1]) return { m: 'w', von: PZ[z.zone - 1][0] * f, bis: PZ[z.zone - 1][1] * f };
      if (z.art === 'hf') return { m: 'hf', von: z.von, bis: z.bis };
      if (z.art === 'hf_pct' && hx) return { m: 'hf', von: Math.round((z.von * hx) / 100), bis: Math.round((z.bis * hx) / 100) };
      if (z.art === 'hf_zone' && hfz && hfz['z' + z.zone]) return { m: 'hf', von: hfz['z' + z.zone], bis: z.zone < 5 && hfz['z' + (z.zone + 1)] ? hfz['z' + (z.zone + 1)] - 1 : hfz.hf_max || hx || hfz['z' + z.zone] + 12 };
      return null;
    }
    const bandTxt = (b, sport) => (b.je ? wz(b.von, sport) + '–' + wt(b.bis, sport) + ' je nach Länge' : b.m === 'hf' ? Math.round(b.von) + '–' + Math.round(b.bis) + ' Schläge' : Math.abs(b.von - b.bis) < (sport === 'rad' ? 1 : 0.6) ? wt((b.von + b.bis) / 2, sport) : wz(b.von, sport) + '–' + wt(b.bis, sport));
    // Was als getroffen gilt: der Bereich und dazu die Messunschärfe (GPS, Wattmesser, Wende)
    const spiel = (sport) => (v) => (sport === 'rad' ? Math.max(3, v * 0.015) : sport === 'schwimm' ? 1 : Math.max(2, v * 0.01));
    function lage(v, b, sport) { // drin · schneller (stärker) · langsamer (schwächer), dazu der Abstand zum Rand in Prozent
      const sp = b.m === 'hf' ? () => 2 : spiel(sport), lo = Math.min(b.von, b.bis), hi = Math.max(b.von, b.bis);
      if (v >= lo - sp(lo) && v <= hi + sp(hi)) return { k: 'drin', d: 0, knapp: Math.round(v) < Math.round(lo) || Math.round(v) > Math.round(hi) }; // knapp daneben zählt als getroffen – das steht dann auch dabei
      const unter = v < lo, d = (100 * (unter ? lo - v : v - hi)) / (unter ? lo : hi), mehr = b.m === 'hf' || sport === 'rad' ? !unter : unter; return { k: mehr ? 'mehr' : 'weniger', d };
    }
    /* Geplanter Satz zu einem gemessenen: ähnliche Länge, ähnliche Zahl – jeder geplante höchstens einmal */
    function zuordnen(G, soll, zielVon) { // zielVon(p) → Zielbereich in deiner Einheit; zwei Sätze gleicher Länge unterscheiden sich nur im Tempo
      const S = soll && Array.isArray(soll.saetze) ? soll.saetze : [], out = new Map(), weg = new Set(), P = [];
      G.forEach((g) => S.forEach((p, i) => {
        if (p.frei ? !(g.frei && g.n === p.n) : p.n === 1 && g.n >= 3) return; // eine Pyramide passt nur zu einer Pyramide
        const l = p.m && g.m ? Math.abs(Math.log(g.m / p.m)) : p.s ? Math.abs(Math.log(g.s / p.s)) : 9; if (l > 0.45) return; const b = zielVon ? zielVon(p) : null, lo = b && b.m === 'w' ? Math.min(b.von, b.bis) : 0, hi = lo ? Math.max(b.von, b.bis) : 0, fern = lo ? Math.min(0.15, g.w < lo ? 1 - g.w / lo : g.w > hi ? g.w / hi - 1 : 0) : 0;
        P.push([l + 0.25 * Math.abs(Math.log(g.n / Math.max(1, p.n))) + 3 * fern, g, i]);
      }));
      P.sort((x, y) => x[0] - y[0] || y[1].n * y[1].s - x[1].n * x[1].s).forEach(([, g, i]) => { if (!out.has(g) && !weg.has(i)) { out.set(g, S[i]); weg.add(i); } }); return out;
    }
    const linear = (x, P) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [a, b] = [P[i - 1], P[i]]; return x <= a[0] ? a[1] : a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return P[P.length - 1][1]; };

    /* o: { sport: 'lauf' | 'rad' | 'schwimm', S (Verlauf), C (Zeile der Auswertung), G { te_aer, te_ana }, a (Athletenwerte), hfz (Pulszonen der Uhr),
         soll: { quelle, titel, saetze: [{ n, s, m, ziel, p, art }] } | null, frueher: [{ id, date, iv }], vo2: [{ date, v }], vo2q: 'garmin' | 'schaetzung',
         schwelle: [{ date, v }] (Schwelle deiner Sportart über die Zeit), date, rpe }
       → null ohne Intervalle, sonst { sport, text, quelle, saetze, haupt, art, A, B, C, D, N, kurz } */
    /* Einlaufen, 25 Minuten zügig, Auslaufen: Die Erkennung nennt das „Stufen“ mit Hauptteil. Liegt der Hauptteil an oder nahe der Schwelle
       und dauert 8 bis 75 Minuten, ist es ein Tempoblock – dann wird er auch so ausgewertet. */
    function alsBlock(AB, sport, a) {
      if (AB && AB.art === 'bloecke' && AB.quelle !== 'uhr' && Array.isArray(AB.teile)) { // ein kurzes, eher lockeres „schnelles Ende“ ist kein Block, den man bewerten müsste
        const B = AB.teile.filter((t) => t.typ === 'block'), b = B[0]; if (B.length === 1) { const k = artVon(V.intWert(b, sport, false), b.s, sport, a || {}, { n: 1, hfx: b.hfx }); if (b.s < 300 || k === 'grundlage' || (b.s < 480 && !['vo2', 'schwelle', 'sweetspot', 'anaerob'].includes(k))) return Object.assign({}, AB, { art: 'stufen' }); }
      }
      if (!AB || AB.art !== 'stufen' || !Array.isArray(AB.teile)) return AB; const H = AB.teile.filter((t) => t.typ === 'haupt'), h = H[0]; if (H.length !== 1 || h.s < 480 || h.s > 4500 || !AB.teile.some((t) => t.typ === 'ein' || t.typ === 'aus')) return AB;
      const w = V.intWert(h, sport, false), art = artVon(w, h.s, sport, a || {}, { n: 1, hfx: h.hfx }); if (!['vo2', 'schwelle', 'sweetspot', 'tempo'].includes(art)) return AB;
      const text = min(h.s) + ' am Stück'; return Object.assign({}, AB, { art: 'bloecke', text, teile: AB.teile.map((t) => (t === h ? Object.assign({}, t, { typ: 'block', nr: 1, satz: 0, name: sport === 'rad' ? 'Block 1' : 'Tempoblock 1' }) : t)), saetze: [{ n: 1, s: h.s, m: null, text }] });
    }
    /* Unterschiedlich lange Abschnitte: Pyramide, Leiter oder gemischt – mit den Längen beim Namen. Kürzere dürfen schneller sein: um das
       zu vergleichen, wird jeder Wert auf die mittlere Länge umgerechnet (Riegel 1981: Tempo ~ Strecke hoch 0,06; Watt ~ Dauer hoch −0,07) */
    function bau(L, W, sport) {
      if (L.length < 3) return null; const rund = (x, g) => Math.max(g, Math.round(x / g) * g), D = sport === 'schwimm' ? (L.every((t) => t.m > 0) ? L.map((t) => t.m) : null) : L.every((t) => t.m >= 150) && sport !== 'rad' ? L.map((t) => rund(t.m, t.m >= 1700 ? 500 : t.m >= 1100 ? 200 : t.m >= 280 ? 100 : 50)) : null, Z = L.map((t) => rund(t.s, t.s >= 240 ? 60 : 30)), ab = (X, f) => mi(X.map((x, i) => Math.abs(f(L[i]) / x - 1)));
      const meter = D && ab(D, (t) => t.m) <= ab(Z, (t) => t.s), X = meter ? D : Z; if (ab(X, meter ? (t) => t.m : (t) => t.s) > 0.05 || new Set(X).size < 2) return null;
      const mx = Math.max(...X), i0 = X.indexOf(mx), i1 = X.lastIndexOf(mx), auf = X.slice(0, i0 + 1).every((x, i, A) => !i || x >= A[i - 1]), zu = X.slice(i1).every((x, i, A) => !i || x <= A[i - 1]), rein = auf && zu && X.slice(i0, i1 + 1).every((x) => x === mx);
      const art = !rein ? 'gemischt' : i0 === 0 ? 'ab' : i1 === X.length - 1 ? 'auf' : 'pyramide', wort = meter ? X.map((x) => (x >= 1000 ? String(x).replace(/(\d)(\d{3})$/, '$1.$2') : String(x))).join('–\u200b') + ' m' : X.map((x) => dez(x / 60).replace(',0', '')).join('–\u200b') + ' min', name = (x) => (meter ? (x >= 1000 ? String(x).replace(/(\d)(\d{3})$/, '$1.$2') : String(x)) : dez(x / 60).replace(',0', '')), ref = Math.exp(mi(X.map((x) => Math.log(x)))), e = sport === 'rad' ? 0.07 : sport === 'schwimm' ? 0.03 : 0.06; // im Wasser hältst du in Pyramiden fast dasselbe Tempo
      return { art, namen: X.map(name), einheit: meter ? 'm' : 'min', text: art === 'gemischt' && X.length > 7 ? X.length + ' Abschnitte, ' + name(Math.min(...X)) + '–' + name(mx) + (meter ? ' m' : ' min') : (art === 'pyramide' ? 'Pyramide ' : art === 'gemischt' ? '' : 'Leiter ') + (X.length <= 9 ? wort : 'mit ' + X.length + ' Abschnitten'), W: W.map((w, i) => (sport === 'rad' ? w * Math.pow(X[i] / ref, e) : w * Math.pow(ref / X[i], e))) };
    }
    // Ohne festen Aufbau: „2 × 20 min“, wenn sie doch gleich lang sind, „18 + 22 min“ bei zwei verschiedenen, sonst nur gezählt
    function freiText(L) {
      const S = L.map((t) => (t.s >= 600 ? Math.round(t.s / 60) * 60 : t.s >= 90 ? Math.round(t.s / 30) * 30 : Math.round(t.s / 5) * 5)), mx = Math.max(...S), mn = Math.min(...S), w = (s) => (s < 90 ? s + ' s' : dez(s / 60).replace(',0', '') + ' min');
      if (L.length >= 2 && mx / mn <= 1.12) return L.length + ' × ' + w(med(S)); return L.length === 2 && mn >= 90 ? w(S[0]).replace(' min', '') + ' + ' + w(S[1]) : L.length + ' schnelle Abschnitte';
    }
    function auswerten(o) {
      const S = o && o.S, sport = o.sport, a = o.a || {}, C = o.C || {}, AB = S && alsBlock(S.ab, sport, a); if (!AB || !Array.isArray(AB.teile) || !['intervalle', 'bloecke'].includes(AB.art)) return null;
      const T = AB.teile, I = T.filter((t) => t.typ === 'int' || t.typ === 'block'); if (!I.length) return null;
      if (S.x && sport !== 'schwimm' && I.some((t) => !t.dr)) { const R0 = V.reiheVonX(S); I.forEach((t) => { if (!t.dr) { const d = V.drittel(R0, t, { sport }); if (d) t.dr = d; } }); } // ältere Auswertungen und Tempoblöcke: Anfang, Mitte und Ende hier rechnen
      const gr = new Map(); I.forEach((t) => { const k = t.typ === 'block' ? 'b' + (t.nr || 1) : t.satz == null ? 'f' : t.satz; if (!gr.has(k)) gr.set(k, []); gr.get(k).push(t); });
      const pauseNach = (t) => { const p = T[T.indexOf(t) + 1]; return p && p.typ === 'pause' ? p.bis - p.von : null; };
      let G = []; gr.forEach((L, k) => {
        const berg = sport === 'lauf' && V.berghoch(L), W = L.map((t) => V.intWert(t, sport, berg)); if (W.some((x) => !(x > 0))) return;
        const sz = typeof k === 'number' ? (AB.saetze || [])[k] || {} : {}, m = mi(W), n3 = Math.max(1, Math.round(W.length / 3)), a3 = mi(W.slice(0, n3)), e3 = mi(W.slice(-n3)), M = L.map((t) => t.m).filter((x) => x > 0), s = med(L.map((t) => t.s));
        const g = { k, L, W, berg, n: L.length, s, m: M.length === L.length ? med(M) : null, w: m, text: sz.text || (k === 'f' ? (sport === 'schwimm' ? AB.text : freiText(L)) : L[0].name + ' · ' + min(s)), frei: k === 'f', uhr: sz.ziel || (k === 'f' && L.every((t) => t.ziel && JSON.stringify(t.ziel) === JSON.stringify(L[0].ziel)) ? L[0].ziel : null), soll_n: sz.soll_n || null, soll_s: sz.soll_s || null, soll_m: sz.soll_m || null };
        g.cv = L.length > 1 ? (100 * Math.sqrt(mi(W.map((x) => (x - m) ** 2)))) / m : null; g.tr = L.length >= 3 ? (besser(sport) * 100 * (e3 - a3)) / a3 : null;
        const bf = g.frei ? bau(L, W, sport) : null; if (bf) { const wm = mi(bf.W), x3 = mi(bf.W.slice(0, n3)), y3 = mi(bf.W.slice(-n3)); g.bau = bf.art; g.text = bf.text; g.laengen = bf.namen; g.laengeE = bf.einheit; g.cv = (100 * Math.sqrt(mi(bf.W.map((x) => (x - wm) ** 2)))) / wm; g.tr = (besser(sport) * 100 * (y3 - x3)) / x3; }
        if (berg) { const ST = L.map((t) => t.st).filter((x) => x != null); g.steig = ST.length ? mi(ST) : null; }
        g.grob = sport === 'lauf' && s < 45; // so kurze Strecken misst GPS nur auf einige Prozent genau
        g.hf = L.every((t) => t.hf) ? Math.round(mi(L.map((t) => t.hf))) : null; g.hfx = L.every((t) => t.hfx) ? Math.round(mi(L.map((t) => t.hfx))) : null;
        const PS = L.slice(0, -1).map(pauseNach).filter((x) => x != null); g.ps = PS.length ? med(PS) : null; const ER = L.map((t) => t.er60).filter((x) => x != null); g.er = ER.length >= 2 || (ER.length && L.length === 1) ? ER : null;
        g.art = artVon(m, s, sport, a, { ps: g.ps, n: L.length, berg, hfx: g.hfx }); G.push(g);
      });
      if (!G.length) return null;
      if (G.length === 1 && (G[0].art === 'grundlage' || (G[0].art === 'renn' && G[0].n === 1)) && !G[0].uhr && !(o.soll && o.soll.saetze && o.soll.saetze.length)) return null; // lockere Wechsel oder eine ruhige Fahrt am Stück ohne Vorgabe: keine Intervalle, die man bewerten müsste
      const zu = zuordnen(G, o.soll, (p) => band(p.ziel, sport, a, o.hfz)); G.forEach((g) => { const p = zu.get(g) || null, bu = band(g.uhr, sport, a, o.hfz), bp = p ? band(p.ziel, sport, a, o.hfz) : null; g.plan = p; g.band = bu || bp; g.bandQ = bu ? 'uhr' : bp ? 'plan' : null; if (!g.soll_n && p && p.n) g.soll_n = p.n; g.soll_p = p && p.p ? p.p : null; g.sollArt = p && p.art ? p.art : null; if (g.berg && g.band && g.band.m === 'w') g.band = null;
        const ZJ = !g.berg && !g.uhr && g.n > 1 ? (g.L.every((t) => t.ziel) ? g.L.map((t) => t.ziel) : p && Array.isArray(p.ziele) && p.ziele.length === g.n ? p.ziele : null) : null, BJ = ZJ ? ZJ.map((q) => band(q, sport, a, o.hfz)) : null; // Pyramide: jede Länge hat ihr eigenes Ziel
        if (BJ && BJ.every((b) => b && b.m === 'w')) { g.bands = BJ; g.band = { m: 'w', von: Math.min(...BJ.map((b) => Math.min(b.von, b.bis))), bis: Math.max(...BJ.map((b) => Math.max(b.von, b.bis))), je: true }; g.bandQ = g.L.every((t) => t.ziel) ? 'uhr' : 'plan'; } });
      const RANG = { vo2: 6, schwelle: 5, anaerob: 4, sweetspot: 4, renn: 3, tempo: 3, sprint: 2, grundlage: 0 }, gew = (g) => g.n * g.s * (1 + (RANG[g.art] || 1) / 3) * (g.plan && G.some((x) => !x.plan) ? 1.6 : 1); /* was geplant war, steht vorn */ G.sort((x, y) => gew(y) - gew(x));
      G.forEach((g) => { // jede Wiederholung einzeln
        g.reps = g.L.map((t, i) => {
          const v = g.W[i], messwert = g.band && g.band.m === 'hf' ? t.hfe || t.hf : v, l = g.band && messwert ? lage(messwert, g.bands ? g.bands[i] : g.band, sport) : null, ps = pauseNach(t), dr = t.dr && t.dr.w ? t.dr : null;
          return { nr: i + 1, von: t.von, bis: t.bis, s: t.s, m: t.m || null, w: v, hf: t.hf || null, hfx: t.hfx || null, hfe: t.hfe || null, hfd: dr ? dr.hf : null, kad: t.kad || null, watt: sport === 'lauf' ? t.w || null : null, gct: t.gct || null, sl: t.sl || null, zuege: t.zuege || null, swolf: t.swolf || null, dr: dr ? dr.w : null, er: t.er60 == null ? null : t.er60, fall: t.fall == null ? null : t.fall, ps: ps == null ? null : Math.round(ps), l: l ? l.k : null, d: l ? l.d : null, knapp: !!(l && l.knapp), gegen: (besser(sport) * 100 * (v - g.w)) / g.w };
        });
      });
      const H = G[0], R = { sport, text: G.length === 1 && (H.bau || (H.frei && sport !== 'schwimm')) ? H.text : AB.text, name: AB.name || null, quelle: AB.quelle || null, einzeln: H.n === 1, art: H.art, artName: H.art ? ART[H.art].name : null, haupt: H, saetze: G, arb: I.reduce((s, t) => s + t.s, 0), rot: C.rot != null ? C.rot : S.ganz && S.ganz.rot, uv2: C.uv2 != null ? C.uv2 : S.ganz && S.ganz.uv2 };
      R.A = ausfuehrung(H, G, sport, o); R.B = reiz(R, o); R.D = entwicklung(H, R, o); R.C = wirkung(R, o); R.N = naechstes(R, o);
      R.kurz = R.A.kurz; return R;
    }

    /* ---------- A · Richtig ausgeführt? ---------- */
    function ausfuehrung(H, G, sport, o) {
      const L = [], rad = sport === 'rad', langs = rad ? 'schwächer' : 'langsamer', schn = rad ? 'stärker' : 'schneller', P = []; // P: [Gewicht, Anteil 0…1]
      const punkt = (id, ton, name, wert, text) => L.push({ id, ton, name, wert, text });
      let treffer = null, mehr = 0, weniger = 0, deckel = 100;
      if (H.band) {
        const Q = H.reps.filter((r) => r.l); treffer = Q.filter((r) => r.l === 'drin').length; mehr = Q.filter((r) => r.l === 'mehr').length; weniger = Q.filter((r) => r.l === 'weniger').length;
        const anteil = treffer / Math.max(1, Q.length), hf = H.band.m === 'hf', v = hf ? Math.round(mi(H.reps.map((r) => r.hfe || r.hf || 0))) + ' Schläge' : wt(H.w, sport), wohl = mehr > 0 && !weniger && H.art === 'vo2' && (!H.sollArt || H.sollArt === 'vo2') && H.cv <= 3 && (H.tr == null || H.tr > -2.5);
        const rest = [mehr ? mehr + (hf ? ' darüber' : ' ' + schn) : null, weniger ? weniger + (hf ? ' darunter' : ' ' + langs) : null].filter(Boolean).join(', ');
        punkt('ziel', anteil >= 0.8 ? 'gut' : anteil >= 0.5 || wohl ? 'hinweis' : 'achtung', H.n > 1 ? 'Zielbereich' : 'Ziel', H.n > 1 ? treffer + ' von ' + Q.length : treffer ? 'getroffen' : mehr ? schn : langs, 'Vorgabe ' + bandTxt(H.band, sport) + ', ' + (H.n > 1 ? 'dein Schnitt ' : 'du warst bei ') + v + (rest && H.n > 1 ? ' – ' + rest : '') + '.' + (Q.some((r) => r.knapp) ? ' Bis ' + (hf ? '2 Schläge' : rad ? Math.round(spiel('rad')(Math.max(H.band.von, H.band.bis))) + ' W' : Math.round(spiel(sport)(Math.max(H.band.von, H.band.bis))) + ' s') + ' daneben zählt noch.' : ''));
        if (!wohl) deckel = Math.round(55 + 45 * anteil); // die Vorgabe verfehlt, aber gleichmäßig: gut gemeint, nicht gut getroffen
        P.push([40, mi(Q.map((r) => (r.l === 'drin' ? 1 : r.l === 'mehr' && wohl ? 0.8 : r.d <= 2 ? 0.6 : r.d <= 4 ? 0.3 : 0)))]);
      }
      const sn = H.soll_n; if (sn && (sn > 1 || H.n > 1)) { const f = H.n / sn; punkt('umfang', f >= 0.99 ? 'gut' : f >= 0.75 ? 'hinweis' : 'achtung', 'Umfang', H.n + ' von ' + sn, f > 1.01 ? (H.n - sn) + ' mehr als geplant.' : f >= 0.99 ? 'Alle geschafft, je ' + (H.m && !rad ? V.streckeWort(Math.round(H.m / (sport === 'schwimm' ? 25 : 10)) * (sport === 'schwimm' ? 25 : 10)) : min(H.s)) + '.' : (sn - H.n) + ' weniger als geplant.'); P.push([20, Math.min(1, f)]); }
      const wild = H.frei && !H.bau, grob = H.grob && !H.band; // ungleiche Abschnitte ohne Muster · zu kurz, um das Tempo zu vergleichen
      if (H.cv != null && !wild && !grob) {
        const best = rad ? Math.max(...H.W) : Math.min(...H.W), schw = rad ? Math.min(...H.W) : Math.max(...H.W);
        const w = H.bau || H.berg ? 1.6 : 1; punkt('gleich', H.cv <= 3 * w ? 'gut' : H.cv <= 5 * w ? 'hinweis' : 'achtung', 'Gleichmäßig', '± ' + dez(H.cv) + ' %', (rad ? 'Stärkstes ' : 'Schnellstes ') + wz(best, sport) + ', ' + (rad ? 'schwächstes ' : 'langsamstes ') + wt(schw, sport) + '.' + (H.bau ? ' Verglichen auf gleiche Länge umgerechnet: Kürzere dürfen ' + schn + ' sein.' : H.berg ? ' Auf die Ebene umgerechnet.' : ''));
        P.push([15, linear(H.cv / w, [[1.5, 1], [3, 0.8], [5, 0.45], [8, 0.1]])]);
      }
      if (H.tr != null && !wild && !grob) {
        const t = H.tr; punkt('einteilung', t <= -4 ? 'achtung' : t <= -2.5 ? 'hinweis' : 'gut', 'Einteilung', (t > 0 ? '+' : t < 0 ? '−' : '±') + dez(Math.abs(t)) + ' %', t <= -2.5 ? 'Das letzte Drittel war ' + langs + ' als das erste: Der Anfang war zu ' + (rad ? 'hart' : 'schnell') + '.' : t >= 1 ? 'Zum Ende ' + schn + ' geworden – gut eingeteilt.' : t <= -1.2 ? 'Zum Ende etwas ' + langs + ', noch im Rahmen.' : 'Vom ersten bis zum letzten gehalten.');
        P.push([15, linear(-t, [[1, 1], [2.5, 0.75], [4, 0.45], [7, 0.1]])]);
      }
      const DR = H.berg ? [] : H.reps.filter((r) => r.dr); if (DR.length >= Math.max(1, H.n * 0.6) && H.s >= 90) { /* am Berg wechselt die Steigung – da sagt der Vergleich von Anfang und Ende nichts */ // das Innere: erstes gegen letztes Drittel jeder Wiederholung
        const a1 = mi(DR.map((r) => r.dr[0])), e1 = mi(DR.map((r) => r.dr[2])), d = (besser(sport) * 100 * (e1 - a1)) / a1; const schnell = d <= -2.5;
        punkt('innen', schnell ? (d <= -5 ? 'achtung' : 'hinweis') : 'gut', H.n > 1 ? 'Im Intervall' : 'Verlauf', wz(a1, sport) + ' → ' + wz(e1, sport), schnell ? 'Du gehst ' + (H.n > 1 ? 'jedes Intervall' : 'den Block') + ' zu ' + (rad ? 'hart' : 'schnell') + ' an und verlierst zum Ende ' + dez(-d) + ' %.' : d >= 2.5 ? 'Du legst ' + (H.n > 1 ? 'innerhalb der Intervalle' : 'zum Ende') + ' zu.' : 'Anfang und Ende fast gleich – ruhig eingeteilt.');
        if (H.n === 1) P.push([30, linear(-d, [[1.5, 1], [3, 0.7], [6, 0.2]])]); else P.push([5, linear(-d, [[2, 1], [5, 0.3]])]);
      }
      if (H.ps != null) {
        const sp = H.soll_p, f = sp ? H.ps / sp : null; punkt('pause', !sp ? 'neutral' : f > 1.7 ? 'achtung' : f > 1.35 ? 'hinweis' : f > 1.15 || f < 0.8 ? 'neutral' : 'gut', 'Pausen', min(H.ps), !sp ? 'Im Schnitt zwischen den Wiederholungen.' : f > 1.35 ? 'Geplant waren ' + min(sp) + '. Längere Pausen machen den Reiz kleiner.' : f > 1.15 ? 'Etwas länger als geplant (' + min(sp) + ').' : f < 0.8 ? 'Kürzer als die geplanten ' + min(sp) + ' – das macht es härter.' : 'Wie geplant.');
        if (sp) P.push([5, linear(Math.abs(f - 1), [[0.12, 1], [0.35, 0.6], [0.8, 0.1]])]);
      }
      const ER = H.reps.map((r) => r.er).filter((x) => x != null); if (ER.length >= 2 && H.s >= 60) { /* bei Antritten kommt der Puls erst danach oben an */
        const f1 = ER[0], fn = ER[ER.length - 1], muede = fn <= f1 - 8; punkt('erholung', muede ? 'hinweis' : fn >= f1 - 3 ? 'gut' : 'neutral', 'Erholung', '−' + Math.round(mi(ER)), 'So viele Schläge fällt dein Puls in der ersten Minute Pause – zuerst ' + f1 + ', zuletzt ' + fn + '.' + (muede ? ' Das wird kleiner: Ermüdung.' : ''));
      }
      const ges = P.reduce((s, x) => s + x[0], 0), punkte = ges >= 25 ? Math.min(deckel, Math.round((100 * P.reduce((s, x) => s + x[0] * x[1], 0)) / ges)) : null, schl = L.filter((x) => x.ton === 'achtung' || x.ton === 'hinweis'), hat = (id) => schl.some((x) => x.id === id);
      const kurz = sn && H.n / sn < 0.75, fade = hat('einteilung'); let titel, ton, text = '';
      const alle = H.reps.length, zb = H.band ? bandTxt(H.band, sport) : '', imS = H.n > 1 ? 'im Schnitt ' : '';
      if (H.band) {
        const an = treffer / Math.max(1, alle);
        if (kurz) { titel = H.n + ' von ' + sn + ' geschafft'; ton = 'achtung'; }
        else if (fade && H.tr <= -4) { titel = rad ? 'Zu hart angefangen' : 'Zu schnell angefangen'; ton = 'achtung'; }
        else if (an >= 0.8 && fade) { titel = 'Getroffen, aber zum Ende ' + langs; ton = 'hinweis'; }
        else if (an >= 0.8) { titel = punkte == null || punkte >= 85 ? 'Sauber ausgeführt' : 'Gut ausgeführt'; ton = 'gut'; }
        else if (mehr >= weniger && mehr >= alle * 0.4) { titel = rad ? 'Stärker als vorgegeben' : 'Schneller als vorgegeben'; ton = H.art === 'vo2' && !fade && (H.sollArt == null || H.sollArt === 'vo2') ? 'gut' : 'hinweis'; }
        else if (weniger >= alle * 0.4) { titel = rad ? 'Schwächer als vorgegeben' : 'Langsamer als vorgegeben'; ton = an >= 0.4 ? 'hinweis' : 'achtung'; }
        else { titel = 'Teilweise im Zielbereich'; ton = 'hinweis'; }
        text = (H.n > 1 ? (treffer === alle ? (alle === 2 ? 'Beide' : 'Alle ' + alle) : treffer ? treffer + ' von ' + alle : 'Keines') + (treffer <= 1 ? ' lag' : ' lagen') + ' im Zielbereich (' + zb + '), ' : 'Vorgabe ' + zb + ', ') + imS + (H.band.m === 'hf' ? 'Puls ' + Math.round(mi(H.reps.map((r) => r.hfe || r.hf || 0))) + ' bei ' + wt(H.w, sport) : (H.n > 1 ? '' : 'du warst bei ') + wt(H.w, sport)) + '.';
      } else if (H.n === 1) { const bad = hat('innen'), zu = L.some((x) => x.id === 'innen' && /legst/.test(x.text)); titel = bad ? (rad ? 'Zu hart begonnen' : 'Zu schnell begonnen') : zu ? 'Zum Ende gesteigert' : 'Gleichmäßig durchgezogen'; ton = bad ? 'hinweis' : 'gut'; text = min(H.s) + ' mit ' + wt(H.w, sport) + '.'; }
      else if (wild) { titel = 'Unregelmäßig gebaut'; ton = 'neutral'; text = H.n + ' schnelle Abschnitte zwischen ' + wz(rad ? Math.min(...H.W) : Math.min(...H.W), sport) + ' und ' + wt(Math.max(...H.W), sport) + '.'; if (sport === 'schwimm') { titel = H.cv <= 3 ? 'Gleichmäßiges Tempo' : 'Wechselndes Tempo'; ton = H.cv <= 3 ? 'gut' : 'neutral'; } }
      else {
        const w = H.bau || H.berg ? 1.6 : 1; if (kurz) { titel = H.n + ' von ' + sn + ' geschafft'; ton = 'achtung'; } else if (grob) { titel = 'Kurz und schnell'; ton = 'gut'; } else if (fade) { titel = H.tr <= -4 ? (rad ? 'Zu hart angefangen' : 'Zu schnell angefangen') : 'Zum Ende ' + langs; ton = H.tr <= -4 ? 'achtung' : 'hinweis'; }
        else if (H.cv <= 3 * w && H.bau && H.bau !== 'gemischt') { titel = 'Gut abgestuft'; ton = 'gut'; } else if (H.cv <= 3 * w) { titel = 'Gleichmäßig durchgezogen'; ton = 'gut'; } else if (H.tr != null && H.tr >= 1.5) { titel = 'Zum Ende ' + schn + ' geworden'; ton = 'gut'; } else { titel = H.cv <= 5 * w ? 'Etwas ungleichmäßig' : 'Ungleichmäßig'; ton = 'hinweis'; }
        text = H.bau ? H.text + ', zwischen ' + wz(Math.min(...H.W), sport) + ' und ' + wt(Math.max(...H.W), sport) + '.' : H.text + ' ' + (H.berg ? (H.steig < 0 ? 'bergab, ' : 'bergauf, ') : '') + imS + 'mit ' + wt(H.w, sport) + (H.berg ? ' auf die Ebene umgerechnet' + (H.steig != null ? ' (' + dez(Math.abs(H.steig)) + ' % ' + (H.steig < 0 ? 'Gefälle' : 'Steigung') + ')' : '') : '') + '.' + (grob ? ' So kurze Strecken misst GPS nur grob. Hier zählen saubere Technik und volle Pausen, nicht das genaue Tempo.' : '');
      }
      if (H.tr != null && !wild && !grob && !fade && H.n >= 3) text += H.tr >= 1 ? (/geworden$/.test(titel) ? ' Das letzte Drittel war ' + dez(H.tr) + ' % ' + schn + ' als das erste.' : ' Zum Ende bist du sogar ' + schn + ' geworden.') : H.tr <= -1.2 ? ' Zum Ende etwas ' + langs + ', aber im Rahmen.' : ' Vom ersten bis zum letzten gehalten.'; else if (fade) text += ' Das letzte Drittel war ' + dez(-H.tr) + ' % ' + langs + ' als das erste.';
      const anders = H.sollArt && H.art && H.sollArt !== H.art && !(['sweetspot', 'schwelle'].includes(H.sollArt) && ['sweetspot', 'schwelle'].includes(H.art)) && !(['tempo', 'renn'].includes(H.sollArt) && ['tempo', 'renn'].includes(H.art));
      const kz = H.band && H.n > 1 ? treffer + ' von ' + alle + ' im Ziel' : titel;
      return { ton, titel, text, punkte, L, treffer, von: alle, anders: anders ? { soll: ART[H.sollArt].name, ist: ART[H.art].name } : null, ohneVorgabe: !H.band, kurz: kz, bandTxt: zb };
    }

    /* ---------- B · Was hat es gebracht? ---------- */
    function reiz(R, o) {
      const H = R.haupt, sport = R.sport, a = o.a || {}, X = R.art ? ART[R.art] : null, L = []; if (!X) return null;
      const gleich = R.saetze.filter((g) => g.art === R.art), arb = gleich.reduce((s, g) => s + g.L.reduce((q, t) => q + t.s, 0), 0), rot = sport === 'schwimm' ? null : R.rot, hatHf = H.hf != null && a.hf_max > 120;
      let stufe = null, D = null; if (X.dosis) { stufe = arb >= X.dosis[1] ? 2 : arb >= X.dosis[0] ? 1 : 0; D = { wert: arb, lo: X.dosis[0], hi: X.dosis[1], max: Math.max(X.dosis[1] * 1.6, arb * 1.08) }; }
      const spitze = H.hfx && a.hf_max ? (100 * H.hfx) / a.hf_max : null, matt = R.art === 'vo2' && H.s >= 120 && spitze != null && spitze < (sport === 'rad' ? 85 : 88); if (matt && stufe > 0) stufe -= 1;
      if (R.art === 'sprint') { const k = gleich.reduce((s, g) => s + g.n, 0); stufe = k >= 6 ? 2 : k >= 4 ? 1 : 0; }
      const WORT = ['Kleiner Reiz für ', 'Guter Reiz für ', 'Starker Reiz für '], titel = R.art === 'grundlage' ? 'Lockere Abschnitte' : WORT[stufe == null ? 1 : stufe] + X.fuer; let text = '';
      if (R.art === 'vo2') {
        const ab = Math.ceil(0.9 * a.hf_max); text = min(arb) + ' harte Zeit.' + (hatHf && rot != null ? (rot >= 45 ? ' Dein Puls lag ' + min(rot) + ' im roten Bereich – ab ' + ab + ' Schlägen, 90 % deiner maximalen Herzfrequenz.' : ' Der Puls kam aber kaum in den roten Bereich (ab ' + ab + ' Schlägen).') : '');
        if (matt) text += ' Für den vollen Reiz muss er höher: etwas härter oder die Pausen kürzer.'; else if (H.s < 60) text += ' Bei so kurzen Intervallen hinkt der Puls hinterher – das Herz arbeitet härter, als er zeigt.';
        text += stufe === 2 ? ' Ab etwa 15 Minuten harter Zeit und mit Intervallen ab 2 Minuten waren die Zuwächse in Studien am größten.' : stufe === 1 ? ' Das wirkt. Am größten waren die Zuwächse in Studien ab etwa 15 Minuten.' : ' Unter 5 Minuten ist der Reiz klein – besser als keiner.';
      } else if (R.art === 'schwelle') text = min(arb) + ' an deiner Schwelle' + (sport === 'schwimm' ? ' (CSS ' + mmss(a.css_s_100m) + ' /100 m)' : sport === 'rad' ? ' (FTP ' + Math.round(a.ftp_ref_w) + ' W)' : ' (' + mmss(a.vt2_pace_s_km) + ' /km)') + '. ' + (stufe === 2 ? 'Genug, um das Tempo zu heben, das du lange halten kannst.' : stufe === 1 ? 'Das wirkt. Ab 20 Minuten wird es ein starker Reiz.' : 'Für die Schwelle ist das kurz – 10 bis 20 Minuten sollten es sein.');
      else if (R.art === 'sweetspot') text = min(arb) + ' im Sweet Spot, zwischen Tempo und Schwelle. ' + (stufe === 2 ? 'Viel Wirkung bei überschaubarer Müdigkeit.' : 'Hier zählt die Menge: Ab 40 Minuten wird es ein starker Reiz.');
      else if (R.art === 'renn' || R.art === 'tempo') text = min(arb) + ' ' + (R.art === 'renn' ? 'in deinem Rennkorridor' : 'zügig, unter der Schwelle') + '. ' + (stufe === 2 ? 'So lernt dein Körper, dieses Tempo mit wenig Aufwand zu halten.' : 'Das Tempo sitzt mit längeren Blöcken besser – ab 40 Minuten zusammen.');
      else if (R.art === 'anaerob') text = min(arb) + ' deutlich über der Schwelle. Das schult, kurze harte Stücke wegzustecken – für lange Rennen die Würze, nicht das Hauptgericht.';
      else if (R.art === 'sprint') text = gleich.reduce((s, g) => s + g.n, 0) + ' kurze, schnelle Abschnitte wecken Nerven und schnelle Muskelfasern. Für die Ausdauer bringen sie wenig – sie halten dich spritzig.';
      else text = 'Gemessen lag das Tempo im lockeren Bereich. Als Grundlage gut, ein harter Reiz war es nicht.';
      if (D) L.push({ id: 'arb', name: 'Harte Zeit', wert: min(arb) }); if (hatHf && rot != null && ['vo2', 'schwelle', 'anaerob'].includes(R.art)) L.push({ id: 'rot', name: 'Im roten Bereich', wert: rot >= 1 ? min(rot) : 'keine' });
      if (H.hfx && a.hf_max) L.push({ id: 'hfx', name: 'Pulsspitzen', wert: H.hfx + ' (' + Math.round(spitze) + ' %)' });
      const te = o.G || {}; if (te.te_aer != null) L.push({ id: 'te', name: 'Trainingseffekt der Uhr', wert: 'aerob ' + dez(te.te_aer) + (te.te_ana != null ? ', anaerob ' + dez(te.te_ana) : '') });
      const an = R.A && R.A.anders; if (an) text = 'Geplant war ' + an.soll + ', gemessen war es ' + an.ist + '. ' + text;
      return { ton: an ? 'hinweis' : stufe === 0 ? 'hinweis' : 'gut', titel, text, stufe, dosis: D, L, quelle: R.art === 'vo2' ? 'Buchheit & Laursen, Sports Med 2013 · Wen et al., J Sci Med Sport 2019' + (H.s < 60 ? ' · Fleckenstein et al., Front Sports Act Living 2024' : '') : X.quelle || '' };
    }

    /* ---------- D · Entwicklung: dieselbe Art Intervalle davor ---------- */
    function entwicklung(H, R, o) {
      const sport = R.sport, a = o.a || {}, F = []; if (!R.art) return null;
      (o.frueher || []).forEach((f) => { if (!f || (f.sport && f.sport !== sport) || !f.iv || !Array.isArray(f.iv.s) || !(f.date < o.date || (f.date === o.date && f.vorher))) return;
        const z = f.iv.s.map((x) => ({ x, art: artVon(x.w, x.s, sport, a, { ps: x.ps, n: x.n, berg: !!x.g, hfx: x.hfx }) })).filter((y) => y.x.w > 0 && !!y.x.g === !!H.berg && y.x.s / H.s >= 0.5 && y.x.s / H.s <= 2 && (y.art === R.art || Math.abs(y.x.w / H.w - 1) <= 0.05)).sort((p, q) => Math.abs(Math.log(p.x.s / H.s)) - Math.abs(Math.log(q.x.s / H.s)))[0];
        if (z) F.push({ id: f.id, date: f.date, t: z.x.t, w: z.x.w, hf: z.x.hf || null, n: z.x.n, s: z.x.s, er: z.x.er == null ? null : z.x.er }); });
      F.sort((x, y) => (x.date < y.date ? 1 : -1)); const L = F.filter((f) => f.date >= plus1(o.date, -190)).slice(0, 9);
      if (!L.length) return { titel: 'Das erste Mal', ton: 'neutral', text: 'Solche Intervalle hast du in den letzten sechs Monaten noch nicht aufgezeichnet. Beim nächsten Mal steht hier der Vergleich.', reihe: [], n: 0 };
      const heute = { date: o.date, w: H.w, hf: H.hf, t: H.text, n: H.n, s: H.s, er: H.er ? Math.round(mi(H.er)) : null, heute: true }, vor = L[0], alt = L[L.length - 1], tage = (x) => Math.round((Date.parse(o.date) - Date.parse(x.date)) / 864e5), b = besser(sport), rad = sport === 'rad';
      const dW = b * (H.w - vor.w), pW = (100 * dW) / vor.w, dH = H.hf && vor.hf ? H.hf - vor.hf : null, wort = (d) => (rad ? Math.abs(Math.round(d)) + ' W ' + (d > 0 ? 'mehr' : 'weniger') : Math.abs(Math.round(d)) + (sport === 'schwimm' ? ' s pro 100 m ' : ' s pro Kilometer ') + (d > 0 ? 'schneller' : 'langsamer'));
      const nah = Math.abs(rad ? dW : dW) < (rad ? 3 : 1), pulsT = dH == null ? '' : Math.abs(dH) < 2 ? ' bei gleichem Puls' : ' bei ' + Math.abs(dH) + ' Schlägen ' + (dH > 0 ? 'mehr' : 'weniger');
      // Wirkungsgrad: Tempo oder Watt pro Herzschlag – fängt auf, wenn du langsamer, aber mit viel weniger Puls unterwegs warst
      const ef = (x) => (x.hf ? (rad ? x.w : 1000 / x.w) / x.hf : null), e0 = ef(heute), e1 = ef(vor), dE = e0 && e1 ? (100 * (e0 - e1)) / e1 : null;
      const urteil = dE != null ? (dE >= 1.2 ? 1 : dE <= -1.2 ? -1 : 0) : pW >= 0.8 ? 1 : pW <= -0.8 ? -1 : 0;
      let text = 'Letztes Mal vor ' + (tage(vor) === 1 ? 'einem Tag' : tage(vor) + ' Tagen') + ' (' + vor.t + '): ' + wt(vor.w, sport) + (vor.hf ? ' bei Puls ' + vor.hf : '') + '. Heute ' + (nah ? 'gleich ' + (rad ? 'stark' : 'schnell') : wort(dW)) + pulsT + '.', lang = null, langT = '';
      if (L.length >= 2 && tage(alt) >= 21) { const dA = b * (H.w - alt.w), eA = ef(alt), dEA = e0 && eA ? (100 * (e0 - eA)) / eA : null; lang = { tage: tage(alt), dW: dA, dE: dEA }; langT = 'Seit ' + (tage(alt) >= 60 ? Math.round(tage(alt) / 30.4) + ' Monaten' : Math.round(tage(alt) / 7) + ' Wochen') + ': ' + (Math.abs(dA) < (rad ? 3 : 1) ? 'gleiches Niveau' : wort(dA)) + (dEA != null && Math.abs(dEA) >= 1 ? ', ' + dez(Math.abs(dEA)) + ' % ' + (dEA > 0 ? 'mehr' : 'weniger') + ' ' + (rad ? 'Watt' : 'Tempo') + ' pro Herzschlag' : '') + '.'; }
      const kurzT = text;
      const richtung = lang && lang.dE != null && Math.abs(lang.dE) >= 1.5 ? Math.sign(lang.dE) : urteil;
      return { titel: richtung > 0 ? 'Du wirst besser' : richtung < 0 ? 'Heute schwerer als sonst' : 'Stabil', ton: richtung > 0 ? 'gut' : richtung < 0 ? 'hinweis' : 'neutral', kurz: langT && richtung !== 0 && Math.sign(lang.dE || lang.dW) === richtung ? langT : kurzT, text: (langT && richtung !== 0 && Math.sign(lang.dE || lang.dW) === richtung ? langT + ' ' + kurzT : kurzT + (langT ? ' ' + langT : '')) + (richtung < 0 ? ' Müdigkeit, Hitze, Wind oder ein beginnender Infekt drücken so einen Wert – erst die Reihe zählt.' : ''), reihe: L.slice().reverse().concat([heute]), n: L.length, dW, dH, dE, lang };
    }

    /* ---------- C · VO2max und Schwelle ---------- */
    const imFenster = (Rr, date, von, bis) => Rr.filter((x) => x.date > plus1(date, von) && x.date <= plus1(date, bis)).map((x) => x.v);
    function wirkung(R, o) {
      const sport = R.sport, a = o.a || {}, art = R.art; if (!art || sport === 'schwimm' || !['vo2', 'schwelle', 'anaerob', 'sweetspot'].includes(art)) return null;
      const Q = (o.vo2 || []).filter((x) => x && x.date && x.v > 15 && x.date <= plus1(o.date, 1)).sort((x, y) => (x.date < y.date ? -1 : 1)), garmin = o.vo2q === 'garmin', out = { reihe: Q.filter((x) => x.date > plus1(o.date, -180)), quelle: garmin ? 'garmin' : 'schaetzung' };
      const nach = Q.filter((x) => x.date >= o.date).pop() || null, vor = Q.filter((x) => x.date < o.date).pop() || null, jetzt = garmin ? nach || vor : Q.length ? { v: med(Q.slice(-5).map((x) => x.v)), date: Q[Q.length - 1].date } : null, F8 = imFenster(Q, o.date, -77, -42), w8 = F8.length ? med(F8) : null;
      const E4 = (o.frueher || []).filter((f) => f && f.iv && f.date > plus1(o.date, -28) && f.date <= o.date && String(f.id) !== String(o.id)).filter((f) => (f.iv.s || []).some((x) => ['vo2', 'anaerob'].includes(artVon(x.w, x.s, f.sport || sport, a, { ps: x.ps, n: x.n, berg: !!x.g, hfx: x.hfx })))), n4 = E4.length + (art === 'vo2' || art === 'anaerob' ? 1 : 0), rot4 = E4.reduce((s, f) => s + (f.iv.rot || 0), 0) + (art === 'vo2' || art === 'anaerob' ? R.rot || 0 : 0);
      const L = []; let titel, text = '', ton = 'neutral';
      if (jetzt) {
        L.push({ id: 'jetzt', name: garmin ? 'VO2max laut Garmin' : 'VO2max, geschätzt', wert: dez(jetzt.v) });
        if (garmin && nach && vor) { const d = nach.v - vor.v; text = 'Nach dieser Einheit zeigt deine Uhr ' + dez(nach.v) + ', vorher ' + dez(vor.v) + '. ' + (Math.abs(d) < 0.95 ? 'Das ist die normale Schwankung der Schätzung, kein Effekt eines Tages. ' : 'So ein Sprung kommt meist von Wetter, Gelände oder einer neuen Schätzung, nicht von einer Einheit. '); }
        if (w8 != null) { const d = jetzt.v - w8; L.push({ id: 'acht', name: 'Gegen vor 8 Wochen', wert: (d > 0 ? '+' : d < 0 ? '−' : '±') + dez(Math.abs(d)) }); text += Math.abs(d) < 0.6 ? 'In acht Wochen ist sie etwa gleich geblieben. ' : !garmin && Math.abs(d) >= 4 ? 'Die Schätzung liegt ' + dez(Math.abs(d)) + ' ' + (d > 0 ? 'höher' : 'tiefer') + ' als vor acht Wochen. So große Schritte macht der Körper selten: Ein Teil davon ist Unsicherheit, zum Beispiel wenn nach einer Pause harte Einheiten fehlten. ' : 'In acht Wochen ist sie um ' + dez(Math.abs(d)) + ' ' + (d > 0 ? 'gestiegen' : 'gefallen') + '. '; ton = d >= 0.6 ? 'gut' : d <= -1 ? 'hinweis' : 'neutral'; }
      }
      if ((art === 'schwelle' || art === 'sweetspot') && !jetzt) return null;
      if (art === 'schwelle' || art === 'sweetspot') { titel = 'Zielt auf die Schwelle, weniger auf die VO2max'; text = 'Schwellentraining hebt vor allem, wie viel deiner VO2max du lange nutzen kannst. ' + text; }
      else {
        L.push({ id: 'dosis', name: 'Letzte 4 Wochen', wert: n4 + (n4 === 1 ? ' Einheit' : ' Einheiten') + (rot4 >= 60 ? ', ' + Math.round(rot4 / 60) + ' min rot' : '') });
        titel = n4 >= 6 ? 'Genug Reize, damit deine VO2max steigt' : n4 >= 3 ? 'Genug, um deine VO2max zu halten' : 'Ein Anfang für deine VO2max';
        text += n4 >= 6 ? 'Zwei solche Einheiten pro Woche brachten in Studien nach sieben Wochen messbar mehr VO2max. Je trainierter du bist, desto kleiner die Schritte.' : n4 >= 3 ? 'Etwa eine pro Woche hält sie. Damit sie steigt, liefen in Studien zwei pro Woche über sieben Wochen.' : 'Messbar wird es erst mit der Reihe: In Studien waren es zwei solche Einheiten pro Woche über sieben Wochen.';
      }
      if (!text) return null; return Object.assign(out, { titel, text: text.trim(), ton, L, n4, rot4, belege: (art === 'vo2' || art === 'anaerob' ? 'Seiler et al., Scand J Med Sci Sports 2013 · Seiler, Appl Physiol Nutr Metab 2024' : 'Joyner & Coyle, J Physiol 2008') + (garmin ? ' · Engel et al., Eur J Appl Physiol 2025' : '') });
    }

    /* ---------- Nächstes Mal ---------- */
    function naechstes(R, o) {
      const H = R.haupt, A = R.A, sport = R.sport, rad = sport === 'rad', schw = sport === 'schwimm', rpe = o.rpe || null, X = R.art ? ART[R.art] : null, hart = rpe != null && rpe >= 9, innen = A.L.find((x) => x.id === 'innen' && x.ton !== 'gut'), fade = H.tr != null && H.tr <= -2.5;
      const treff = A.treffer == null ? null : A.treffer / A.von, ruhiger = rad ? '5–10 Watt' : schw ? '1–2 Sekunden pro 100 m' : '3–5 Sekunden pro Kilometer', wieder = H.n > 1 ? H.text : min(H.s);
      if (A.anders) return { titel: 'Beim Ziel bleiben', text: 'Nächstes Mal bewusst ' + A.anders.soll + ': ' + (H.band ? A.bandTxt : 'die Vorgabe aus dem Plan') + ', auch wenn sich mehr gut anfühlt.' };
      if (fade) return { titel: 'Ruhiger anfangen', text: 'Gleiche Vorgabe, aber die ersten zwei ' + ruhiger + ' ruhiger. Ziel: Die letzte ist so ' + (rad ? 'stark' : 'schnell') + ' wie die erste.' };
      if (treff != null && treff < 0.5 && H.reps.filter((r) => r.l === 'weniger').length > H.reps.length / 2) return { titel: 'Vorgabe prüfen', text: 'Das Ziel war heute zu hoch. Beim nächsten Mal ausgeruht noch einmal versuchen – klappt es wieder nicht, passt die Schwelle in deinem Profil nicht mehr.' };
      if (innen) return { titel: 'Anfang zügeln', text: 'Geh ' + (H.n > 1 ? 'jedes Intervall' : 'den Block') + ' im ersten Drittel ' + ruhiger + ' ruhiger an. Der Reiz bleibt gleich, du hältst länger durch.' };
      if (hart) return { titel: 'Noch einmal genauso', text: 'Du hast alles gehalten, aber es war fast maximal. Erst wenn sich ' + wieder + ' leichter anfühlt, eine Stufe weiter.' };
      if (!X || R.art === 'grundlage' || R.art === 'sprint') return { titel: 'So beibehalten', text: R.art === 'sprint' ? 'Volle Pausen, saubere Technik. Mehr als acht bis zehn bringen hier wenig.' : 'Als Wechsel im lockeren Training passt das.' };
      const genug = { vo2: 1.3, anaerob: 1, schwelle: 2, sweetspot: 2.2, tempo: 2.5, renn: 3 }[R.art] || 1.5, voll = R.B && R.B.dosis && R.B.dosis.wert >= R.B.dosis.hi * genug;
      if (voll) return { titel: 'Umfang reicht', text: 'Die harte Zeit ist hoch genug. Jetzt lieber ' + (rad ? '3–5 Watt mehr' : schw ? 'eine Sekunde pro 100 m schneller' : '2–3 Sekunden pro Kilometer schneller') + ' als mehr Umfang – und nur, wenn dein Tune grün ist.' };
      if (H.frei) return { titel: 'Noch einmal so', text: 'Gleicher Aufbau, gleiches Gefühl. Erst wenn ' + (H.bau ? 'der längste Abschnitt' : 'das Ende') + ' leichter geht, ' + (rad ? 'ein paar Watt mehr' : schw ? 'eine Sekunde pro 100 m schneller' : '2–3 Sekunden pro Kilometer schneller') + '.' };
      if (H.n === 1) return { titel: 'Etwas länger', text: 'Du hast den Block gehalten. Nächstes Mal ' + (H.s >= 1200 ? '5' : '3') + ' Minuten mehr, gleiches Tempo.' };
      if (H.s >= 540 && !H.m || (rad && H.s >= 540)) { const neu = Math.round(H.s / 60) + (H.s >= 1200 ? 3 : 2); return { titel: 'Etwas länger', text: 'Du hast ' + wieder + ' gehalten. Nächstes Mal ' + H.n + ' × ' + neu + ' min bei gleicher ' + (rad ? 'Leistung' : 'Anstrengung') + '. Erst der Umfang, dann ' + (rad ? 'die Watt.' : 'das Tempo.') }; }
      const mehr = Math.max(1, Math.round(H.n * 0.15)); return { titel: mehr === 1 ? 'Eine Wiederholung mehr' : mehr + ' Wiederholungen mehr', text: 'Du hast ' + wieder + ' gehalten. Nächstes Mal ' + (H.n + mehr) + ' statt ' + H.n + ', gleiche' + (rad ? ' Leistung' : 's Tempo') + '. Erst der Umfang, dann ' + (rad ? 'die Watt' : 'das Tempo') + (sport === 'lauf' ? ' – das schont Sehnen und Schienbein.' : '.') };
    }
    return { bau, freiText, ART, artVon, alsBlock, band, bandTxt, lage, auswerten, wt, wz, min, zuordnen };
  })();
  /* ==== Version 71: Intervalle – Ende ==== */

  /* ==== Version 71: Ausdauer – Anfang ====
     Der Ausdauerwert (0–100) fasst zusammen, was Ausdauer ausmacht – nach dem Modell von Joyner & Coyle (VO2max, Schwelle, Ökonomie)
     und der Haltbarkeit als vierter Größe (Maunder 2021, Jones 2023):
       Motor        25 %  VO2max (Garmin, sonst geschätzt aus lockeren Einheiten)
       Schwelle     35 %  Schwellentempo, FTP in W/kg, CSS – was davon da ist; darin steckt auch die Ökonomie
       Haltbarkeit  20 %  Puls-Drift in langen Einheiten und wie lang sie sind
       Grundlage    20 %  Trainingsbelastung über sechs Wochen (CTL) und wie regelmäßig du trainierst
     Jeder Teil steht auf derselben Skala: 0 Einstieg · 50 gut trainiert · 80 vorn im Amateursport · 100 Weltklasse. Die Punkte
     dazwischen sind eine Einordnung von Dreiklang, keine Messung – deshalb zählt die Richtung über Wochen mehr als die Zahl.
     Schwellen entstehen auf zwei Wegen: aus deinen härtesten Einheiten, hochgerechnet auf eine Stunde (Riegel 1981), und aus Puls gegen
     Tempo oder Watt in ruhigen Stücken (was du bei deinem Schwellenpuls schaffst). Ohne Darstellung. */
  const ausdauer = (function () {
    const V = verlauf, med = V.med, mi = (L) => L.reduce((s, x) => s + x, 0) / L.length, zahl = (x, lo, hi) => (x != null && isFinite(+x) && +x >= lo && +x <= hi ? +x : null);
    const lin = (x, P) => { if (x == null) return null; if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + ((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0])) * (P[i][1] - P[i - 1][1]); return P[P.length - 1][1]; };
    const SKALA = { // Männer; Frauen: VO2max − 8, Watt/kg und Lauftempo rund 11 % niedriger, CSS 7 Sekunden langsamer – so groß sind die Abstände der Bestleistungen etwa
      vo2: [[25, 5], [35, 20], [45, 40], [52, 52], [60, 68], [68, 82], [75, 93], [82, 100]],
      wkg: [[1, 5], [2, 25], [2.5, 36], [3, 47], [3.5, 58], [4, 69], [4.5, 79], [5, 88], [5.5, 95], [6, 100]],
      kmh: [[7, 5], [9, 16], [10.5, 28], [12, 42], [13.5, 55], [15, 67], [16.5, 78], [18, 88], [19.5, 95], [21, 100]],
      css: [[66, 100], [72, 93], [78, 85], [85, 76], [92, 67], [100, 57], [110, 46], [120, 36], [135, 22], [150, 12], [180, 4]],
      drift: [[-3, 92], [0, 88], [1, 84], [3, 74], [5, 62], [8, 45], [12, 25], [18, 8]], langRad: [[45, 10], [60, 20], [90, 34], [120, 46], [180, 65], [240, 78], [300, 88], [360, 95], [420, 100]], langLauf: [[25, 8], [40, 20], [60, 38], [90, 60], [120, 76], [150, 88], [180, 95], [210, 100]],
      ctl: [[5, 5], [15, 16], [30, 30], [45, 45], [60, 58], [80, 72], [100, 84], [120, 93], [145, 100]],
    };
    const STUFEN = [[90, 'Weltklasse'], [80, 'Vorn im Amateursport'], [65, 'Sehr stark'], [50, 'Gut trainiert'], [35, 'Solide Basis'], [20, 'Im Aufbau'], [0, 'Am Anfang']];
    const stufe = (x) => (STUFEN.find(([g]) => x >= g) || STUFEN[STUFEN.length - 1])[1];
    const frau = (a) => a.geschlecht === 'w', TEIL = [['motor', 'Motor', 25], ['schwelle', 'Schwelle', 35], ['halt', 'Haltbarkeit', 20], ['basis', 'Grundlage', 20]];
    // gewichtete Gerade durch [x, y, Gewicht] → { a, b, r2 }
    function gerade(P) {
      const W = P.reduce((s, p) => s + p[2], 0); if (!(W > 0) || P.length < 3) return null; const mx = P.reduce((s, p) => s + p[0] * p[2], 0) / W, my = P.reduce((s, p) => s + p[1] * p[2], 0) / W;
      let sxx = 0, sxy = 0, syy = 0; P.forEach(([x, y, w]) => { sxx += w * (x - mx) ** 2; sxy += w * (x - mx) * (y - my); syy += w * (y - my) ** 2; }); if (!(sxx > 0)) return null;
      const b = sxy / sxx; return { a: my - b * mx, b, r2: syy > 0 ? (sxy * sxy) / (sxx * syy) : 1 };
    }
    /* Was du bei deinem Schwellenpuls schaffst: ruhige Stücke (alltag-motor, ruhigeStuecke) nahe der Schwelle, mit deiner eigenen Steigung
       von Puls gegen Tempo bis zum Schwellenpuls verlängert. Je näher ein Stück dran ist, desto mehr zählt es. P: [{ s, x, hf }] */
    function beiPuls(P, LT, bLo, bHi, b0) {
      if (!LT || P.length < 3) return null; const g1 = (p) => Math.min(p.s, 1200), Q = P.filter((p) => p.hf >= 100 && p.hf <= LT + 12), G = gerade(Q.map((p) => [p.x, p.hf, g1(p)])), HF = Q.map((p) => p.hf), sp = HF.length ? Math.max(...HF) - Math.min(...HF) : 0, q = G && G.r2 >= 0.25 ? 0.7 * Math.max(0, Math.min(1, (sp - 10) / 40)) : 0;
      const b = G ? q * Math.max(bLo, Math.min(bHi, G.b)) + (1 - q) * b0 : b0; // deine eigene Steigung zählt umso mehr, je größer die Spanne der gemessenen Pulswerte ist – sonst gilt der übliche Wert
      const N = Q.filter((p) => p.hf >= LT - 32), s = N.reduce((y, p) => y + g1(p), 0); if (s < 600) return null; const g = (p) => g1(p) * Math.exp(-((LT - p.hf) ** 2) / 392), W = N.reduce((y, p) => y + g(p), 0);
      return { x: N.reduce((y, p) => y + g(p) * (p.x + (LT - p.hf) / b), 0) / W, nah: Math.max(...N.map((p) => p.hf)) >= LT - 15, n: N.length, s };
    }
    const seit = (D, d) => Math.round((Date.parse(D) - Date.parse(d)) / 864e5);
    const frisch = (D, d) => 1 - 0.0009 * Math.max(0, seit(D, d) - 42); // ohne neuen Beleg gilt ein alter weiter, verliert aber nach sechs Wochen rund 0,6 % je Woche
    const gewicht = (n) => (n <= 42 ? 1 : Math.max(0.2, 1 - (n - 42) / 172));
    const fenster = (L, D, n) => L.filter((x) => x.date > plus(D, -n) && x.date <= D);

    /* ---------- Laufen ---------- */
    function besteStuecke(Q, D, n, M) { const out = {}; fenster(Q, D, n).forEach((q) => { if (!q.be) return; M.forEach((m) => { const t = +q.be[m]; if (t > 0 && (!out[m] || t < out[m].t)) out[m] = { t, date: q.date, id: q.id }; }); }); return out; }
    function lauf(K, D) {
      const a = K.a, LT = zahl(a.vt2_hf, 100, 220), hx = zahl(a.hf_max, 120, 230), vp = zahl(a.vt2_pace_s_km, 120, 600), v0 = vp ? 1000 / vp : null;
      const SG = (n) => fenster(K.laufD, D, n).flatMap((q) => (q.sg || []).map((z) => ({ s: z[0], x: 1000 / z[1], hf: z[2] }))), puls = beiPuls(SG(42), LT, 27, 47, 32) || beiPuls(SG(84), LT, 27, 47, 32); // 32 Schläge je m/s sind rund 9 je km/h
      /* harte Belege aus einem halben Jahr, hochgerechnet auf eine Stunde (Riegel: Zeit ~ Strecke hoch 1,06, also Tempo ~ Zeit hoch −0,0566): ein schnelles Stück am Stück oder die Summe harter Intervalle. Ob es
         hart war, sagt der Puls – ein lockerer Zehner sagt nichts über die Schwelle. In Intervalleinheiten zählen die Sätze, nicht die Strecke samt Trabpausen */
      let best = null; const nimm = (v, o) => { const w = v * frisch(D, o.date); if (!best || w > best.v) best = Object.assign({ v: w }, o); };
      fenster(K.laufD, D, 180).forEach((q) => {
        const I = q.iv && q.iv.a === 'i' ? q.iv.s || [] : []; if (!I.length && q.be) [1500, 3000, 5000, 10000, 21098].forEach((m) => { const t = +q.be[m], h = q.bh ? q.bh[m] : null; if (!(t >= 300)) return; const v = (m / t) * Math.pow(Math.min(t, 7200) / 3600, 0.0566); if (h && hx ? h < 0.85 * hx : !(v0 && v >= v0 * 0.95)) return; nimm(v, { art: 'strecke', m, t, date: q.date, id: q.id }); });
        I.forEach((z) => { const ges = Math.min(3600, z.n * z.s); if (z.g || !(z.w > 0) || z.s < 120 || ges < 600 || (hx && z.hfx && z.hfx < 0.88 * hx)) return; nimm((1000 / z.w) * Math.pow(ges / 3600, 0.0566) * (1 - 0.045 * Math.max(0, Math.min(1.2, (z.ps || 0) / z.s) - 0.5)), { art: 'satz', text: z.t, w: z.w, date: q.date, id: q.id }); });
      });
      if (best && best.v < 0.94 * (puls ? puls.x : v0 || 0)) best = null; // ein hartes Stück ist immer eine Untergrenze: Liegt es darunter, war es nicht am Limit (oder eine Ampel lag dazwischen)
      if (!puls && !best) return null; const n = best ? seit(D, best.date) : null; let v;
      if (best && puls) { const wb = gewicht(n), wp = puls.nah ? 0.6 : 0.35; v = (wb * best.v + wp * puls.x) / (wb + wp); if (n <= 42) v = Math.max(best.v * 0.99, Math.min(best.v * 1.04, v)); } else v = best ? best.v : puls.x;
      if (v0) v = Math.max(v0 * 0.85, Math.min(v0 * 1.12, v)); // gegen Ausreißer (GPS, falscher Schwellenpuls)
      const f = frau(a) ? 0.89 : 1; return { v, p: 1000 / v, puls: puls ? 1000 / puls.x : null, best: best ? Object.assign({ p: 1000 / best.v }, best) : null, unsicher: !(n != null && n <= 56) && !(puls && puls.nah), punkte: lin((v * 3.6) / f, SKALA.kmh), n: fenster(K.lauf, D, 42).length };
    }
    /* ---------- Rad ---------- */
    const FAKTOR = { 300: 1.2, 600: 1.1, 1200: 1.05, 1800: 1.03, 3600: 1 }, DAUERN = [5, 30, 60, 300, 600, 1200, 1800, 3600];
    const besteWatt = (E, D, n) => { const B = {}; fenster(E, D, n).forEach((e) => DAUERN.concat([120]).forEach((s) => { const w = +e['p' + s]; if (w > 0 && (!B[s] || w > B[s].w)) B[s] = { w, date: e.date, id: e.id }; })); return B; };
    function rad(K, D) {
      const a = K.a, kg = zahl(a.gewicht_ref_kg, 30, 200), k0 = kg || 75, fp = zahl(a.ftp_ref_w, 60, 600), hfR = K.vt2Rad || zahl(a.vt2_hf, 100, 220);
      const SG = (n) => fenster(K.radA, D, n).flatMap((q) => (q.sg || []).map((z) => ({ s: z[0], x: z[1] / k0, hf: z[2] }))), p = beiPuls(SG(42), hfR, 22, 50, 32) || beiPuls(SG(84), hfR, 22, 50, 32); let w1 = p ? p.x * k0 : null; // je Watt pro Kilo steigt der Puls um rund 32 Schläge
      /* Bestleistungen aus einem halben Jahr, geteilt durch den üblichen Abstand zur Schwelle. Fünf und zehn Minuten leben auch vom Antritt:
         Wer spritzig ist, käme damit zu hoch heraus. Liegt dieser Weg über dem aus 20 Minuten und mehr, zählt die Mitte */
      let kz = null, lg = null; fenster(K.rad, D, 180).forEach((e) => Object.keys(FAKTOR).forEach((s) => { const roh = +e['p' + s]; if (!(roh > 0)) return; const x = { w: (roh / FAKTOR[s]) * frisch(D, e.date), s: +s, roh, date: e.date, id: e.id }; if (x.s <= 600) { if (!kz || x.w > kz.w) kz = x; } else if (!lg || x.w > lg.w) lg = x; }));
      fenster(K.radA, D, 180).forEach((q) => ((q.iv && q.iv.s) || []).forEach((z) => { const ges = Math.min(3600, z.n * z.s); if (!(z.w > 0) || z.n < 2 || z.s < 180 || ges < 900 || (hfR && z.hfx && z.hfx < hfR - 8)) return; const w = z.w * Math.pow(ges / 3600, 0.07) * (1 - 0.045 * Math.max(0, Math.min(1.2, (z.ps || 0) / z.s) - 0.5)) * frisch(D, q.date); if (!lg || w > lg.w) lg = { w, art: 'satz', text: z.t, roh: Math.round(z.w), date: q.date, id: q.id }; })); // harte Sätze, zusammengezählt und auf eine Stunde umgerechnet: Eine Pause drückt sonst den besten 20-Minuten-Wert
      const best = kz && lg ? (kz.w > lg.w ? Object.assign({}, lg, { w: Math.min(lg.w * 1.12, (kz.w + lg.w) / 2), dazu: kz, neu: kz.date > lg.date ? kz.date : lg.date }) : lg) : lg || (kz ? Object.assign({}, kz, { w: kz.w * 0.96 }) : null);
      if (w1 && !p.nah && (best || fp)) w1 = Math.min(w1, 1.06 * Math.max(best ? best.w : 0, fp || 0)); // weit unter der Schwelle gemessen: nicht weiter hochrechnen, als Bestleistung und Profil hergeben
      const hart = !!best && (w1 ? best.w >= 0.92 * w1 : !!fp && best.w >= 0.88 * fp); if (!w1 && !hart) return null; // ohne harte Minuten sagt die Leistungskurve nichts über die Schwelle
      const n = hart ? seit(D, best.neu || best.date) : null; let w = hart ? best.w : w1; if (hart && w1) { const wb = gewicht(n), wp = p.nah ? 0.6 : 0.35; w = Math.max(best.w, (wb * best.w + wp * w1) / (wb + wp)); if (n <= 42) w = Math.min(best.w * 1.06, w); }
      if (fp) w = Math.max(fp * 0.8, Math.min(fp * 1.25, w));
      const B = besteWatt(K.rad, D, 90), PK = [300, 600, 1200].filter((s) => B[s]).map((s) => [s, B[s].w * s, 1]), G = PK.length === 3 ? gerade(PK) : null, cp = G && G.b > 60 && G.b < 550 && G.a > 4000 && G.a < 45000 ? { w: G.b, vorrat: G.a / 1000 } : null;
      const f = frau(a) ? 0.89 : 1; return { w, wkg: kg ? w / kg : null, puls: w1, best, cp: cp && Math.abs(cp.w / w - 1) <= 0.12 ? cp : null, /* nur, wenn die drei Bestwerte wirklich am Limit waren */ unsicher: !(n != null && n <= 56) && !(p && p.nah), punkte: kg ? lin(w / kg / f, SKALA.wkg) : null, beste: B, nurUnten: !hart, n: fenster(K.rad, D, 90).length };
    }
    /* ---------- Schwimmen: vorhergesagte CSS ----------
       1 · Test (400 und 200 m) der letzten 8 Wochen · 2 · zwei schnellste Strecken am Stück: Tempo der Meter dazwischen
       3 · Sätze mit kurzer Pause: Was du zehnmal 100 m mit 20 Sekunden Pause hältst, liegt nah an deiner CSS – je länger die Pause, desto mehr Aufschlag */
    function schwimmen(K, D) {
      const a = K.a, C0 = zahl(a.css_s_100m, 50, 240), B = besteStuecke(K.schwimm, D, 90, [50, 100, 200, 300, 400, 800, 1000, 1500, 1900, 3800]), T = [];
      fenster(K.schwimmE, D, 90).forEach((e) => { [[100, e.fs100], [400, e.fs400]].forEach(([m, t]) => { if (t > m * 0.5 && t < m * 2.6 && (!B[m] || t < B[m].t)) B[m] = { t: +t, date: e.date, id: e.id }; }); }); // Garmins schnellste 100 und 400 m – auch ohne Originaldatei
      const test = K.css.filter((x) => x.date <= D && x.date > plus(D, -56)).pop() || null; if (test) T.push({ art: 'test', css: test.css, g: 3, text: 'Test vom ' + +test.date.slice(8, 10) + '.' + +test.date.slice(5, 7) + '.' });
      [[100, 400], [200, 400], [200, 800], [400, 800], [400, 1500], [100, 800]].forEach(([x, y]) => { if (!B[x] || !B[y]) return; const c = ((B[y].t - B[x].t) / (y - x)) * 100, py = (B[y].t / y) * 100, px = (B[x].t / x) * 100; if (px >= py || c < py * 0.995 || c > py * 1.12 || (C0 && py > C0 * 1.1)) return; T.push({ art: 'paar', css: c, g: y >= 800 ? 1.2 : 1, text: x + ' und ' + y + ' m' }); });
      const ST = []; fenster(K.schwimm, D, 42).forEach((q) => ((q.iv && q.iv.s) || []).forEach((z) => { if (!(z.m > 0) || z.n * z.m < 600 || z.ps == null || !(z.w > 0) || z.ps > z.s * 0.5 || (C0 && z.w > C0 * 1.08)) return; ST.push({ css: z.w * (1 + 0.1 * Math.max(0, z.ps / z.s - 0.1)), t: z.t, date: q.date, w: z.w }); }));
      if (ST.length) { ST.sort((x, y) => x.css - y.css); const k = ST[Math.min(ST.length - 1, ST.length >= 4 ? 1 : 0)]; T.push({ art: 'satz', css: k.css, g: 1.4, text: k.t + ' in ' + V.mmss(k.w), satz: k }); }
      if (!T.length) return null; const te = T.find((x) => x.art === 'test'), W = T.filter((x) => x.art !== 'test'), g = W.reduce((s, x) => s + x.g, 0); let c = te ? (W.length ? 0.6 * te.css + 0.4 * (W.reduce((s, x) => s + x.css * x.g, 0) / g) : te.css) : W.reduce((s, x) => s + x.css * x.g, 0) / g;
      if (B[400]) c = Math.max(c, B[400].t / 4); if (C0) c = Math.max(C0 * 0.85, Math.min(C0 * 1.15, c)); const sp = T.length > 1 ? Math.max(1, Math.sqrt(mi(T.map((x) => (x.css - c) ** 2)))) : 3;
      return { css: c, spanne: Math.min(6, sp), wege: T, punkte: lin(frau(a) ? c - 7 : c, SKALA.css), beste: B, n: fenster(K.schwimmE, D, 90).length };
    }

    /* ---------- VO2max: Garmin, sonst die eigene Schätzung ---------- */
    function vo2Reihe(o, sport) { // → { q: 'garmin' | 'schaetzung' | null, L: [{ date, v }] }
      const k = sport === 'rad' ? 'rad' : 'lauf', g = (o.vo2g || []).filter((x) => x && x[k] > 15).map((x) => ({ date: x.date, v: +x[k] })).sort((x, y) => (x.date < y.date ? -1 : 1)); if (g.length >= 2) return { q: 'garmin', L: g };
      const s = (o.vo2s || []).filter((x) => x && x.sport === (k === 'rad' ? 'bike' : 'run') && x.vo2 > 15).map((x) => ({ date: x.date, v: +x.vo2 })).sort((x, y) => (x.date < y.date ? -1 : 1)); return s.length >= 3 ? { q: 'schaetzung', L: s } : { q: null, L: [] };
    }
    const vo2Am = (R, D) => { if (R.q === 'garmin') { const x = R.L.filter((y) => y.date <= D && y.date > plus(D, -75)).pop(); return x ? x.v : null; } const F = fenster(R.L, D, 90); return F.length >= 3 ? med(F.slice(-7).map((x) => x.v)) : null; };

    /* ---------- Haltbarkeit und Grundlage ---------- */
    function haltbarkeit(K, D) {
      const F = fenster(K.lang, D, 84), dr = F.filter((x) => x.dec != null).slice(-6).map((x) => x.dec), lr = Math.max(0, ...F.filter((x) => x.sport === 'rad').map((x) => x.min)), ll = Math.max(0, ...F.filter((x) => x.sport === 'lauf').map((x) => x.min));
      if (!lr && !ll) return null; const pl = Math.max(lr ? lin(lr, SKALA.langRad) : 0, ll ? lin(ll, SKALA.langLauf) : 0), d = dr.length >= 2 ? med(dr) : null; return { drift: d, n: dr.length, rad: lr || null, lauf: ll || null, punkte: d != null ? 0.55 * lin(Math.max(0, d), SKALA.drift) + 0.45 * pl : 0.8 * pl };
    }
    function grundlage(K, D) {
      const c = K.ctl.get(D) != null ? K.ctl.get(D) : (() => { for (let i = 1; i < 8; i++) { const x = K.ctl.get(plus(D, -i)); if (x != null) return x; } return null; })(); if (c == null) return null;
      let ak = 0; for (let w = 0; w < 12; w++) { const m = K.woche.get(plus(montag(D), -7 * w)); if (m && (m.n >= 2 || m.min >= 90)) ak++; } return { ctl: c, wochen: ak, punkte: 0.8 * lin(c, SKALA.ctl) + 0.2 * ((100 * ak) / 12) };
    }

    /* ---------- Alles zusammen ----------
       o: { heute, athlet, einheiten, analysen, schwimm, css (Tests: { date, css_s }), vo2g, vo2s, pmc, lthrRad } */
    function kern(o) {
      const a = o.athlet || {}, h = o.heute, E = (o.einheiten || []).filter((e) => e && !e.is_parent && e.date && e.date <= h), nach = (x, y) => (x.date < y.date ? -1 : 1), AN = (o.analysen || []).filter((x) => x && x.date && x.date <= h).sort(nach);
      const K = { a, heute: h, o, rad: E.filter((e) => RAD_TYP.test(e.type || '')).sort(nach), schwimmE: E.filter((e) => /swim/.test(e.type || '')).sort(nach), lauf: AN.filter((x) => x.sport === 'lauf'), laufD: AN.filter((x) => x.sport === 'lauf' && !/treadmill|indoor|virtual/.test(x.typ_garmin || '')), /* auf dem Laufband schätzt die Uhr das Tempo nur */ radA: AN.filter((x) => x.sport === 'rad'), schwimm: (o.schwimm || []).filter((x) => x && x.date <= h).sort(nach), css: (o.css || []).filter((x) => x && x.date && x.css_s > 40).map((x) => ({ date: x.date, css: +x.css_s })).sort(nach), ctl: new Map((o.pmc || []).filter((r) => r && r.ctl != null).map((r) => [r.date, +r.ctl])), woche: new Map(), vt2Rad: zahl(o.lthrRad, 100, 220) || zahl(a.lthr_rad, 100, 220) };
      K.vl = vo2Reihe(o, 'lauf'); K.vr = vo2Reihe(o, 'rad'); const dec = new Map(AN.filter((x) => x.decoupling_pct != null).map((x) => [String(x.id), x.decoupling_pct]));
      K.lang = E.filter((e) => LAUF_TYP.test(e.type || '') || RAD_TYP.test(e.type || '')).map((e) => ({ date: e.date, sport: RAD_TYP.test(e.type) ? 'rad' : 'lauf', min: (+e.moving_s || +e.dur_s || 0) / 60, dec: dec.has(String(e.id)) ? dec.get(String(e.id)) : null })).filter((x) => x.min >= 25 && x.min < 1440).sort(nach);
      E.forEach((e) => { const m = (+e.moving_s || +e.dur_s || 0) / 60; if (m < 10) return; const k = montag(e.date), w = K.woche.get(k) || { n: 0, min: 0 }; w.n++; w.min += m; K.woche.set(k, w); });
      return K;
    }
    function am(K, D, vor) { // der Wert an einem Tag → { wert, teile: { motor, schwelle, halt, basis }, lauf, rad, schwimmen, vo2 } · vor: der Stand davor – ohne neuen Beleg gilt eine Schwelle bis zu zwölf Wochen weiter, sonst spränge der Wert
      const weiter = (x, k) => (x ? Object.assign(x, { seit: D }) : vor && vor[k] && vor[k].seit > plus(D, -84) ? Object.assign({}, vor[k], { alt: true }) : null);
      const a = K.a, vl = vo2Am(K.vl, D), vr = vo2Am(K.vr, D), v = Math.max(vl || 0, vr || 0) || null, L = weiter(lauf(K, D), 'lauf'), R = weiter(rad(K, D), 'rad'), S = weiter(schwimmen(K, D), 'schwimmen'), H = haltbarkeit(K, D), B = grundlage(K, D), P = {};
      if (v) P.motor = lin(frau(a) ? v + 8 : v, SKALA.vo2); const SW = [[L, 0.4], [R, 0.4], [S, 0.2]].filter((x) => x[0] && x[0].punkte != null), g = SW.reduce((s, x) => s + x[1], 0); if (SW.length) P.schwelle = SW.reduce((s, x) => s + x[0].punkte * x[1], 0) / g; if (H) P.halt = H.punkte; if (B) P.basis = B.punkte;
      if (P.schwelle == null && P.motor == null) return { wert: null, teile: P, lauf: L, rad: R, schwimmen: S, halt: H, basis: B, vo2: { lauf: vl, rad: vr } };
      const da = TEIL.filter(([k]) => P[k] != null), ges = da.reduce((s, x) => s + x[2], 0); return { wert: ges >= 45 ? da.reduce((s, [k, , w]) => s + P[k] * w, 0) / ges : null, voll: ges === 100, teile: P, lauf: L, rad: R, schwimmen: S, halt: H, basis: B, vo2: { lauf: vl, rad: vr } };
    }
    /* → { jetzt, reihe: [{ date, wert, vo2l, vo2r, lauf (s/km), rad (W), css }] je Woche, gegen: { 4, 12, 26 } Wochen, teile: [...], stufe, schwach } */
    function stand(o, wochen) {
      const K = kern(o), n = wochen || 26, reihe = []; let vorher = null; for (let w = n; w >= 0; w--) { const D = plus(o.heute, -7 * w), x = am(K, D, vorher); vorher = x; reihe.push({ date: D, _p: { lauf: x.lauf && x.lauf.punkte, rad: x.rad && x.rad.punkte, schwimmen: x.schwimmen && x.schwimmen.punkte }, teile: x.teile, vo2l: x.vo2.lauf, vo2r: x.vo2.rad, lauf: x.lauf ? x.lauf.p : null, rad: x.rad ? x.rad.w : null, css: x.schwimmen ? x.schwimmen.css : null, ctl: x.basis ? x.basis.ctl : null, drift: x.halt ? x.halt.drift : null }); if (w === 0) reihe.jetzt = x; }
      { // Kommt eine Sportart erst später dazu (oder ihr erster Beleg), darf der Wert nicht springen: Davor gilt ihr erster bekannter Stand
        const SP = [['lauf', 0.4], ['rad', 0.4], ['schwimmen', 0.2]].filter(([k]) => reihe[reihe.length - 1]._p[k] != null), g = SP.reduce((s, x) => s + x[1], 0); SP.forEach(([k]) => { for (let i = reihe.length - 2; i >= 0; i--) if (reihe[i]._p[k] == null) reihe[i]._p[k] = reihe[i + 1]._p[k]; });
        reihe.forEach((x) => { if (g) x.teile = Object.assign({}, x.teile, { schwelle: SP.reduce((s, [k, w]) => s + x._p[k] * w, 0) / g }); delete x._p; });
      }
      { const DA = TEIL.filter(([k]) => reihe.jetzt.teile[k] != null), ges = DA.reduce((s, y) => s + y[2], 0); reihe.forEach((x) => { x.wert = ges >= 45 && reihe.jetzt.wert != null && DA.every(([k]) => x.teile[k] != null) ? DA.reduce((s, [k, , g]) => s + x.teile[k] * g, 0) / ges : null; }); } // Vergleiche gelten nur mit denselben Teilen: Fehlt einer, springt der Wert sonst ohne Grund
      ['lauf', 'rad', 'css'].forEach((k) => { const W = reihe.map((r) => r[k]); reihe.forEach((r, i) => { if (i && i < reihe.length - 1 && W[i] != null && W[i - 1] != null && W[i + 1] != null) r[k] = med([W[i - 1], W[i], W[i + 1]]); }); }); // Median aus drei Wochen: Eine einzelne Woche mit neuen schnellen Stücken soll die Linie nicht zacken lassen
      const jetzt = reihe.jetzt, vor = (w) => reihe[reihe.length - 1 - w] || null, gegen = {}; [4, 12, 26].forEach((w) => { const v = vor(w); if (!v || w > n) return; const d = (k, r) => (reihe[reihe.length - 1][k] != null && v[k] != null ? +(reihe[reihe.length - 1][k] - v[k]).toFixed(r == null ? 1 : r) : null); gegen[w] = { wert: d('wert'), lauf: d('lauf'), rad: d('rad'), css: d('css'), vo2l: d('vo2l'), vo2r: d('vo2r'), ctl: d('ctl'), drift: d('drift') }; });
      const teile = TEIL.map(([k, name, g]) => ({ k, name, g, p: jetzt.teile[k] == null ? null : jetzt.teile[k], d12: vor(12) && vor(12).teile[k] != null && jetzt.teile[k] != null ? jetzt.teile[k] - vor(12).teile[k] : null })), da = teile.filter((t) => t.p != null);
      return { heute: o.heute, jetzt, reihe: reihe.slice(), gegen, teile, stufe: jetzt.wert == null ? null : stufe(jetzt.wert), schwach: da.length >= 3 ? da.slice().sort((x, y) => x.p - y.p)[0].k : null, vo2q: { lauf: K.vl.q, rad: K.vr.q }, vo2: { lauf: K.vl.L, rad: K.vr.L }, uhr: uhrWerte(K), K };
    }
    // Womit die Uhr selbst rechnet (aus der Originaldatei der letzten Einheit)
    function uhrWerte(K) { const f = K.radA.filter((x) => x.u && x.u.ftp).pop(), l = K.lauf.filter((x) => x.u && x.u.lthr).pop(); return { ftp: f ? { v: f.u.ftp, date: f.date } : null, lthr: l ? { v: l.u.lthr, date: l.date } : null }; }
    // Was eine einzelne Einheit verschoben hat: der Wert mit ihr gegen den Wert ohne sie, am selben Tag
    function durch(o, id, date) {
      const ohne = (L) => (L || []).filter((x) => x && String(x.id) !== String(id)), mit = am(kern(Object.assign({}, o, { heute: date })), date), vor = am(kern(Object.assign({}, o, { heute: date, einheiten: ohne(o.einheiten), analysen: ohne(o.analysen), schwimm: ohne(o.schwimm), vo2g: (o.vo2g || []).filter((x) => x && x.date < date), vo2s: ohne(o.vo2s), pmc: (o.pmc || []).filter((r) => r && r.date < date) })), date);
      return mit.wert != null && vor.wert != null ? { wert: mit.wert, d: mit.wert - vor.wert, lauf: mit.lauf && vor.lauf ? mit.lauf.p - vor.lauf.p : null, rad: mit.rad && vor.rad ? mit.rad.w - vor.rad.w : null, css: mit.schwimmen && vor.schwimmen ? mit.schwimmen.css - vor.schwimmen.css : null } : null;
    }
    /* Leistungskurve: beste Watt je Dauer, zwei Zeiträume · → [{ s, jetzt, vor, wkg, date }] */
    function wattKurve(o) {
      const E = (o.einheiten || []).filter((e) => e && !e.is_parent && RAD_TYP.test(e.type || '') && e.date <= o.heute), A1 = besteWatt(E, o.heute, 90), B1 = besteWatt(E.filter((e) => e.date <= plus(o.heute, -90)), plus(o.heute, -90), 275), kg = zahl((o.athlet || {}).gewicht_ref_kg, 30, 200);
      return DAUERN.map((s) => ({ s, jetzt: A1[s] ? A1[s].w : null, vor: B1[s] ? B1[s].w : null, date: A1[s] ? A1[s].date : null, id: A1[s] ? A1[s].id : null, wkg: A1[s] && kg ? A1[s].w / kg : null })).filter((x) => x.jetzt || x.vor);
    }
    return { stand, am, kern, durch, vo2Reihe, wattKurve, stufe, STUFEN, TEIL, SKALA, lin, gerade };
  })();
  /* ==== Version 71: Ausdauer – Ende ==== */

  /* ==== Version 62: Lauftechnik – Anfang ====
     Aus den Läufen der letzten zwölf Wochen: wie du bei gleichem Tempo läufst (Schrittfrequenz, Bodenkontakt, vertikale
     Bewegung), wohin es sich bewegt, was sich bei Ermüdung ändert – und daraus ein Schwerpunkt mit Aufwärmen und Hinweisen
     für jede Laufeinheit. Verglichen wird immer bei gleichem Tempo auf flachem Stück (die Tempo-Tabelle jeder Einheit),
     nie der Schnitt ganzer Läufe: Schneller laufen heißt von selbst mehr Schritte und kürzeren Bodenkontakt.
     Laufband-Läufe bleiben außen vor – dort stimmt das Tempo der Uhr nicht.
     Belege (Stärke in Klammern): Schrittfrequenz +5–10 % senkt die Last an Knie und Hüfte (gut: Heiderscheit 2011,
     Lenhart 2014); ob das Verletzungen verhindert, ist offen (teils: Luedke 2016 und Kliethermes 2021 dafür, Szymanek 2020
     dagegen, Übersicht Anderson 2022). Trainierte Läufer wählen eine Frequenz knapp unter ihrer sparsamsten (de Ruiter 2014).
     Schweres Krafttraining und Sprünge verbessern die Laufökonomie (gut: Llanos-Lagos 2024). Weniger Auf und Ab hängt mit
     besserer Ökonomie zusammen (teils: Folland 2017, Moore 2016). Sprünge und Steigerungen im Aufwärmen machten Läufer in
     kleinen Studien direkt danach sparsamer (teils: Barnes 2015, Wei 2020). */
  const technik = (function () {
    const r = (x, n) => (x == null || !isFinite(x) ? null : +(+x).toFixed(n || 0));
    const FELD = [['kad', 2, 1], ['gct', 3, 1], ['vo', 4, 0.1], ['sl', 5, 1], ['vr', 6, 0.1], ['hf', 7, 1], ['pw', 8, 1]]; // Spalte der Tempo-Tabelle, Faktor (mm → cm, ‰ → %)
    const tempoVon = (f) => 157.5 + 15 * f; // Mitte des Tempo-Fachs in s/km
    const draussen = (c) => c && c.sport === 'lauf' && Array.isArray(c.tb) && c.tb.length && !/treadmill|indoor|virtual/.test(c.typ_garmin || '');
    function sammeln(L) { // Tempo-Tabellen mehrerer Läufe zusammenlegen → { Fach: { s, n, kad, gct, … } } (zeitgewichtet)
      const Z = {};
      L.forEach((c) => c.tb.forEach((row) => {
        const x = (Z[row[0]] = Z[row[0]] || { s: 0, n: 0 }); x.s += row[1]; x.n++;
        FELD.forEach(([k, i, f]) => { if (row[i] != null) { x[k] = (x[k] || 0) + row[i] * f * row[1]; x[k + 'w'] = (x[k + 'w'] || 0) + row[1]; } });
      }));
      Object.keys(Z).forEach((f) => { const x = Z[f]; FELD.forEach(([k]) => { x[k] = x[k + 'w'] >= 60 ? x[k] / x[k + 'w'] : null; delete x[k + 'w']; }); });
      return Z;
    }
    const DEZ = { kad: 0, gct: 0, vo: 1, sl: 0, vr: 1, hf: 0, pw: 0 };
    function gleichesTempo(A, B, minS) { // B − A bei gleichem Tempo: gewichtet mit der gemeinsamen Zeit je Fach
      const out = { s: 0 }, S = {};
      Object.keys(A).forEach((f) => {
        const a = A[f], b = B[f]; if (!b || a.s < minS || b.s < minS) return; const w = Math.min(a.s, b.s); out.s += w;
        ['kad', 'gct', 'vo', 'sl', 'vr'].forEach((k) => { if (a[k] != null && b[k] != null) { S[k] = S[k] || [0, 0]; S[k][0] += (b[k] - a[k]) * w; S[k][1] += w; } });
      });
      Object.keys(S).forEach((k) => { out[k] = r(S[k][0] / S[k][1], k === 'vo' || k === 'vr' ? 2 : 1); });
      return out.s >= 300 ? out : null;
    }
    /* Das Profil → { laeufe, minuten, fach: [{ f, p, s, kad, gct, vo, sl, vr, hf, pw }], locker (das Fach mit der meisten lockeren Zeit),
       trend (letzte 4 Wochen gegen die 8 davor, bei gleichem Tempo), linie (Schrittfrequenz = a + b · Tempo in m/s),
       ermuedung (Median aus langen Läufen: Bodenkontakt, Frequenz, Auf und Ab vom ersten zum letzten Drittel) } – oder null */
    function profil(checks, a, heute, ohne) {
      a = a || {}; if (!/^\d{4}-\d\d-\d\d$/.test(heute || '')) return null;
      const von = plus(heute, -84), mitte = plus(heute, -28);
      const L = (checks || []).filter((c) => draussen(c) && c.date > von && c.date <= heute && String(c.id) !== String(ohne));
      if (!L.length) return null;
      const Z = sammeln(L), F = Object.keys(Z).map((f) => +f).sort((x, y) => x - y).filter((f) => Z[f].s >= 180);
      if (!F.length) return null;
      const zeile = (f) => { const x = Z[f], o = { f, p: tempoVon(f), s: Math.round(x.s), n: x.n }; Object.keys(DEZ).forEach((k) => { o[k] = r(x[k], DEZ[k]); }); return o; };
      const fach = F.map(zeile), vt1 = +a.vt1_pace_s_km > 0 ? +a.vt1_pace_s_km : null;
      const ruhig = fach.filter((x) => x.kad != null && (!vt1 || x.p >= vt1 - 12)), wahl = (ruhig.length ? ruhig : fach.filter((x) => x.kad != null)).slice().sort((x, y) => y.s - x.s)[0] || null;
      const neu = L.filter((c) => c.date > mitte), alt = L.filter((c) => c.date <= mitte);
      const trend = neu.length >= 2 && alt.length >= 2 ? gleichesTempo(sammeln(alt), sammeln(neu), 120) : null;
      if (trend) { trend.neu = neu.length; trend.alt = alt.length; trend.min = Math.round(trend.s / 60); }
      let linie = null; // Schrittfrequenz über dem Tempo – für „was wäre bei diesem Tempo normal?“
      const Q = fach.filter((x) => x.kad != null);
      if (Q.length >= 3) { const W = Q.reduce((s, x) => s + x.s, 0), mv = Q.reduce((s, x) => s + (1000 / x.p) * x.s, 0) / W, mk = Q.reduce((s, x) => s + x.kad * x.s, 0) / W, sxx = Q.reduce((s, x) => s + (1000 / x.p - mv) ** 2 * x.s, 0), sxy = Q.reduce((s, x) => s + (1000 / x.p - mv) * (x.kad - mk) * x.s, 0); if (sxx > 0) linie = { a: r(mk - (sxy / sxx) * mv, 1), b: r(sxy / sxx, 2) }; }
      const E = L.filter((c) => c.er && +c.min >= 60 && (c.er.gct || c.er.kad)), dm = (k) => { const v = E.filter((c) => c.er[k]).map((c) => c.er[k][1] - c.er[k][0]).sort((x, y) => x - y); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
      const ermuedung = E.length >= 2 ? { n: E.length, gct: r(dm('gct'), 0), kad: r(dm('kad'), 1), vo: r(dm('vo'), 1) } : null;
      return { von, bis: heute, laeufe: L.length, minuten: Math.round(fach.reduce((s, x) => s + x.s, 0) / 60), fach, locker: wahl, trend, linie, ermuedung, hatDyn: fach.some((x) => x.gct != null) };
    }
    // Garmins Farbbereiche (alle Läufer mit Garmin, alle Tempi gemischt) – nur zur Einordnung, kein Ziel
    const GARMIN = { kad: [[185, 'höher als bei 95 von 100 Läufern'], [174, 'höher als bei 70 von 100'], [163, 'im Mittelfeld'], [151, 'niedriger als bei 70 von 100'], [0, 'niedriger als bei 95 von 100']],
      gct: [[308, 'länger als bei 95 von 100 Läufern'], [278, 'länger als bei 70 von 100'], [249, 'im Mittelfeld'], [218, 'kürzer als bei 70 von 100'], [0, 'kürzer als bei 95 von 100']] };
    const garmin = (k, x) => (x == null || !GARMIN[k] ? '' : (GARMIN[k].find((g) => x >= g[0]) || [0, ''])[1]);
    const BELEG_WARM = { quelle: 'Barnes et al., J Sci Med Sport 2015 · Wei et al., Front Physiol 2020', beleg: 'teils', satz: 'Sprünge und Steigerungen im Aufwärmen machten Läufer in kleinen Studien direkt danach sparsamer.' };
    /* Der Schwerpunkt → { id, name, befund, ziel, zielKad: [lo, hi] | null, takt (Bodenkontakte eines Fußes in 20 s), warum, rennen, ehrlich, beleg, quelle, auto }
       wahl: 'frequenz' | 'ermuedung' | 'bodenkontakt' | 'vertikal' | 'erhalten' – deine eigene Wahl; sonst wählt Dreiklang aus den Daten:
       1. Schrittfrequenz, wenn sie im lockeren Tempo mindestens 4 unter deinem Ziel aus dem Profil liegt (Vorgabe 170)
       2. Technik bei Ermüdung, wenn in langen Läufen der Bodenkontakt um 8 ms oder mehr wächst oder die Frequenz um 3 oder mehr sinkt
       3. Bodenkontakt, wenn er im lockeren Tempo bei 278 ms oder mehr liegt (Garmins unteres Drittel)
       4. Auf und ab, wenn das vertikale Verhältnis bei gleichem Tempo in vier Wochen um 0,4 Prozentpunkte oder mehr gestiegen ist
       5. sonst: erhalten */
    const FOKUS_NAME = { frequenz: 'Schrittfrequenz', ermuedung: 'Technik halten, wenn es lang wird', bodenkontakt: 'Kürzerer Bodenkontakt', vertikal: 'Weniger auf und ab', erhalten: 'Technik stabil – erhalten', grundlagen: 'Technik-Grundlagen' };
    const kz = (x, n) => String((+x).toFixed(n == null ? 1 : n)).replace('.', ',');
    function fokus(P, a, wahl) {
      a = a || {}; const L = P && P.locker, k = L ? L.kad : null, gross = +a.groesse_cm >= 185 ? Math.round(+a.groesse_cm) : null, E = P ? P.ermuedung : null;
      const wunsch = +a.kadenz_ziel_spm >= 150 && +a.kadenz_ziel_spm <= 200 ? +a.kadenz_ziel_spm : 170, takt = k != null ? Math.round(k / 6) : null;
      const erm = !!E && ((E.gct != null && E.gct >= 8) || (E.kad != null && E.kad <= -3));
      const auto = k == null ? 'grundlagen' : k <= wunsch - 4 ? 'frequenz' : erm ? 'ermuedung' : L.gct != null && L.gct >= 278 ? 'bodenkontakt' : P.trend && P.trend.vr != null && P.trend.vr >= 0.4 ? 'vertikal' : 'erhalten';
      const id = wahl && FOKUS_NAME[wahl] && wahl !== 'grundlagen' ? wahl : auto, basis = { id, name: FOKUS_NAME[id], auto: id === auto && !wahl, vorschlag: auto, zielKad: null, takt, ehrlich: '' };
      if (id === 'grundlagen') return Object.assign(basis, { befund: P ? 'In deinen Läufen fehlen Schrittdaten.' : 'Noch keine ausgewerteten Läufe aus den letzten zwölf Wochen.', ziel: 'Einmal pro Woche Steigerungen und Lauf-ABC',
        warum: 'Kurze Technikreize halten den Schritt sauber – auch ohne Messwerte. Sobald die Uhr Schrittfrequenz und Bodenkontakt liefert, wird der Schwerpunkt persönlich.', rennen: 'Ein sauberer Schritt hält auch dann, wenn die Beine müde werden.', beleg: 'teils', quelle: 'Moore, Sports Med 2016' });
      if (id === 'frequenz') {
        const tief = k != null && k <= wunsch - 4, lo = k == null ? wunsch - 2 : Math.round(k * (tief ? 1.03 : 1.02)), hi = k == null ? wunsch + 2 : Math.max(lo + 2, tief ? Math.min(Math.round(k * 1.05), wunsch) : Math.round(k * 1.04));
        return Object.assign(basis, { zielKad: [lo, hi], fern: wunsch, takt: Math.round((lo + hi) / 12), befund: k == null ? 'Für deine Läufe liegen noch keine Schrittdaten vor.' : 'Im lockeren Tempo machst du ' + k + ' Schritte pro Minute.', ziel: lo + '–' + hi + ' Schritte pro Minute im lockeren Tempo',
          warum: 'Mehr Schritte bei gleichem Tempo heißt: kürzere Schritte, der Fuß landet näher unter dem Körper. Schon 5 % mehr senken die Last an Knie und Hüfte messbar.' + (gross ? ' Große Läufer haben von Natur aus eine etwas niedrigere Frequenz – deshalb zählt bei ' + gross + ' cm dein eigener Wert plus 3 bis 5 %, kein fester Richtwert wie 180.' : ' Einen festen Richtwert wie 180 gibt es nicht – es zählt dein eigener Wert plus 3 bis 5 %.'),
          rennen: 'Im Marathon machst du über 30 000 Schritte. Weniger Last pro Schritt heißt: Knie, Hüfte und Schienbein halten länger durch – und du läufst die letzten 10 Kilometer noch sauber.',
          ehrlich: 'Ob eine höhere Frequenz Verletzungen verhindert, ist nicht bewiesen: Zwei Studien fanden weniger Schienbein- und Knochenprobleme, eine mit Soldaten fand keinen Zusammenhang.',
          beleg: 'teils', quelle: 'Heiderscheit et al., Med Sci Sports Exerc 2011 · Lenhart et al., Med Sci Sports Exerc 2014 · Kliethermes et al., Br J Sports Med 2021 · Szymanek et al., Int J Sports Phys Ther 2020 · Anderson et al., Sports Med Open 2022' + (gross ? ' · Luedke & Rauh, Front Sports Act Living 2021' : '') });
      }
      if (id === 'ermuedung') return Object.assign(basis, {
        befund: erm ? 'In deinen langen Läufen ' + [E.gct >= 8 ? 'wird der Bodenkontakt zum Ende ' + E.gct + ' ms länger' : '', E.kad <= -3 ? 'sinkt die Schrittfrequenz um ' + Math.abs(Math.round(E.kad)) : ''].filter(Boolean).join(' und ') + ' – bei gleichem Tempo.' : E ? 'In deinen langen Läufen bleibt der Schritt bisher stabil (Bodenkontakt ' + (E.gct > 0 ? '+' : '') + E.gct + ' ms zum Ende).' : 'Für den Vergleich fehlen noch zwei Läufe über 60 Minuten.',
        ziel: 'Im letzten Drittel derselbe Schritt wie am Anfang' + (k != null ? ' (' + k + ' pro Minute)' : ''), warum: 'Mit müden Beinen sackt der Schritt ab: Der Fuß bleibt länger am Boden, jeder Schritt bremst mehr. Wer das übt und Waden und Hüfte kräftigt, verliert am Ende weniger Tempo.',
        rennen: 'Die zweite Hälfte entscheidet. Wer bei Kilometer 30 noch so läuft wie bei Kilometer 5, muss nicht schneller werden – nur weniger langsamer.', beleg: 'teils', quelle: 'Moore, Sports Med 2016 · Llanos-Lagos et al., Sports Med 2024' });
      if (id === 'bodenkontakt') return Object.assign(basis, { befund: L && L.gct != null ? 'Im lockeren Tempo bleibt dein Fuß ' + L.gct + ' ms am Boden – ' + garmin('gct', L.gct) + ' mit Garmin.' : 'Für deine Läufe liegt kein Bodenkontakt vor.',
        ziel: L && L.gct != null ? 'Über Wochen unter ' + (Math.round(L.gct / 5) * 5 - 10) + ' ms im lockeren Tempo' : 'Federnd laufen, kurz am Boden', warum: 'Ein kurzer, federnder Bodenkontakt nutzt die Sehnen wie eine Feder. Das kommt von kräftigen Waden und Füßen – nicht davon, die Füße bewusst hochzureißen. Schweres Krafttraining und Sprünge verbessern die Laufökonomie.',
        rennen: 'Jeder Schritt kostet etwas weniger Energie. Über Stunden summiert sich das.', ehrlich: 'Ob ein kurzer Bodenkontakt allein sparsamer macht, ist in Studien uneinheitlich. Sicher ist der Weg über Kraft.', beleg: 'gut', quelle: 'Llanos-Lagos et al., Sports Med 2024 · Moore, Sports Med 2016' });
      if (id === 'vertikal') { const d = P && P.trend && P.trend.vr != null ? P.trend.vr : null; return Object.assign(basis, {
        befund: d != null && d >= 0.4 ? 'Bei gleichem Tempo hebst du dich pro Schritt mehr als vor einem Monat: Das vertikale Verhältnis stieg um ' + kz(d) + ' Prozentpunkte.' : L && L.vr != null ? 'Im lockeren Tempo liegt dein vertikales Verhältnis bei ' + kz(L.vr) + ' % – so viel deiner Schrittlänge geht nach oben.' : 'Für deine Läufe liegt kein vertikales Verhältnis vor.',
        ziel: d != null && d >= 0.4 ? 'Zurück auf den Wert vom Vormonat' : 'Der Kopf bleibt auf einer Höhe', warum: 'Kraft, die dich nach oben hebt, bringt dich nicht nach vorn. Weniger Auf und Ab hängt in Studien mit besserer Laufökonomie zusammen.',
        rennen: 'Flacher laufen spart bei jedem Schritt ein wenig – am meisten, wenn du müde bist.', beleg: 'teils', quelle: 'Folland et al., Med Sci Sports Exerc 2017 · Moore, Sports Med 2016' }); }
      return Object.assign(basis, { befund: k == null ? 'Für deine Läufe liegen noch keine Schrittdaten vor.' : 'Im lockeren Tempo ' + k + ' Schritte pro Minute' + (L.gct != null ? ' und ' + L.gct + ' ms Bodenkontakt' : '') + ' – stabil.',
        ziel: 'So bleiben', warum: 'Trainierte Läufer finden meist von selbst einen sparsamen Schritt. Große Umstellungen bringen dann wenig – kurze Technikreize halten ihn frisch.',
        rennen: 'Ein eingeschliffener Schritt hält auch unter Ermüdung.', beleg: 'teils', quelle: 'Moore, Sports Med 2016 · de Ruiter et al., Eur J Sport Sci 2014' });
    }
    // Übungen fürs Aufwärmen: Name, Umfang, so geht’s
    const UEB = {
      takt: (F) => ({ n: 'Schnelle Schritte auf der Stelle', d: '2 × 20 s', w: 'Kleine, schnelle Schritte' + (F.takt ? ' im Zieltakt: ' + F.takt + '-mal setzt der rechte Fuß in 20 Sekunden auf.' : ', die Füße bleiben flach über dem Boden.') }),
      skip: () => ({ n: 'Skipping', d: '2 × 20 m', w: 'Knie nur halb hoch, Füße schnell – als wäre der Boden heiß.' }),
      kurz: () => ({ n: 'Steigerung mit kurzen Schritten', d: '3 × 15 s', w: 'Locker schneller werden, die Schritte bleiben kurz und schnell. Dazwischen gehen.' }),
      steig: () => ({ n: 'Steigerung', d: '3 × 15 s', w: 'Locker schneller werden, aufrecht bleiben. Dazwischen gehen.' }),
      ausfall: () => ({ n: 'Ausfallschritte im Gehen', d: '2 × 8 je Seite', w: 'Aufrecht, das hintere Knie fast zum Boden. Weckt Hüfte und Gesäß.' }),
      stand: () => ({ n: 'Einbeinstand mit Kniehub', d: '2 × 20 s je Seite', w: 'Standbein fest, das Becken bleibt waagerecht.' }),
      pogo: () => ({ n: 'Fußgelenkshüpfen', d: '2 × 15', w: 'Kleine, schnelle Sprünge aus dem Fußgelenk, Knie fast gestreckt – kurz am Boden wie ein Ball.' }),
      hoch: () => ({ n: 'Marschieren mit hohem Becken', d: '2 × 20 m', w: 'Groß machen, Knie anheben – das Becken bleibt auf einer Höhe.' }),
      flach: () => ({ n: 'Steigerung ohne Hüpfen', d: '3 × 15 s', w: 'Schneller werden, der Kopf bleibt auf einer Linie. Dazwischen gehen.' }),
      pendel: () => ({ n: 'Beinpendel', d: '10 je Seite', w: 'Locker vor und zurück schwingen, Oberkörper ruhig.' }),
    };
    const WARM = { frequenz: ['takt', 'skip', 'kurz'], ermuedung: ['ausfall', 'stand', 'steig'], bodenkontakt: ['pogo', 'skip', 'steig'], vertikal: ['hoch', 'skip', 'flach'], erhalten: ['pendel', 'skip', 'steig'], grundlagen: ['pendel', 'skip', 'steig'] };
    const KLASSE = { regeneration: 'ruhe', opener: 'ruhe', rennen: 'ruhe', laufgehen: 'ruhe', lang: 'lang', lang_renn: 'lang', lang_progressiv: 'lang', schwelle: 'hart', vo2: 'hart', renntempo: 'hart', huegel: 'hart', cruise: 'hart', tempowechsel: 'hart', fahrtspiel: 'hart', progressiv: 'hart', test: 'hart', sprint: 'hart', koppel: 'koppel' };
    /* Technik für eine geplante Laufeinheit → { klasse, fokus, aufwaermen: [{ n, d, w }], minuten, achten: [Text], warm (Beleg fürs Aufwärmen) } – oder null (kein Lauf, Ruhe-Einheit) */
    function einheit(F, s) {
      if (!F || !s || s.sport !== 'laufen') return null;
      const kl = KLASSE[s.typ] || (s.lang ? 'lang' : s.hart >= 2 ? 'hart' : 'locker'); if (kl === 'ruhe') return null;
      const Z = F.zielKad, zt = Z ? Z[0] + '–' + Z[1] + ' Schritte pro Minute' : '', achten = [];
      const hatSteig = s.typ === 'steiger' || s.typ === 'lauf_abc'; // die Einheit bringt Steigerungen schon mit
      if (kl === 'koppel') achten.push('Direkt nach dem Rad: die ersten 3 Minuten bewusst kurze, schnelle Schritte' + (Z ? ' (' + zt + ')' : '') + '. So finden die Beine ihren Laufrhythmus schneller.');
      else if (F.id === 'frequenz') {
        if (kl === 'locker') achten.push('4 × 1 Minute im Zieltakt (' + zt + '), dazwischen 4 Minuten normal. Das Tempo bleibt gleich – nur die Schritte werden kürzer.', 'Lass dir die Schrittfrequenz auf der Uhr anzeigen. Oder zähl 20 Sekunden lang den rechten Fuß: ' + F.takt + ' ist das Ziel.');
        if (kl === 'lang') achten.push('Ab der Hälfte alle 15 Minuten 1 Minute im Zieltakt (' + zt + '). Müde Beine machen lange, langsame Schritte – genau dann lohnt es sich.');
        if (kl === 'hart') achten.push('Im Einlaufen 2 × 1 Minute im Zieltakt (' + zt + '). In den schnellen Abschnitten nicht daran denken – dort stimmt die Frequenz von selbst.');
      } else if (F.id === 'ermuedung') {
        if (kl === 'locker') achten.push('In den letzten 10 Minuten so laufen wie in den ersten: aufrecht, schnelle leichte Schritte.');
        if (kl === 'lang') achten.push('Ab der Hälfte alle 10 Minuten kurz prüfen: aufrecht, Blick nach vorn, Schritte schnell und leicht.', 'In den letzten 20 Minuten zählt nur eines: derselbe Takt wie am Anfang.');
        if (kl === 'hart') achten.push('In der letzten Wiederholung auf die Haltung achten: aufrecht bleiben, Arme locker, die Schritte nicht länger ziehen.');
      } else if (F.id === 'bodenkontakt') {
        if (kl === 'locker') achten.push('3 × 30 Sekunden „leise laufen“: so auftreten, dass du dich kaum hörst. Dazwischen normal.');
        if (kl === 'lang') achten.push('Jede halbe Stunde 30 Sekunden „leise laufen“ – so auftreten, dass du dich kaum hörst.');
        if (kl === 'hart') achten.push('In den schnellen Abschnitten aktiv vom Boden abdrücken, nicht in den Schritt fallen.');
      } else if (F.id === 'vertikal') {
        if (kl === 'hart') achten.push('In den schnellen Abschnitten: Der Kopf bleibt auf einer Höhe, die Kraft geht nach vorn.');
        else achten.push((kl === 'lang' ? 'Jede halbe Stunde' : '3 ×') + ' 1 Minute: Stell dir eine niedrige Decke vor – der Kopf bleibt auf einer Höhe, die Kraft geht nach vorn.');
      } else {
        if (kl === 'locker' && !hatSteig) achten.push('Zum Schluss 4 Steigerungen über 15 Sekunden: locker schneller werden, dazwischen voll erholen.');
        if (kl === 'lang') achten.push('Nichts Besonderes: locker und gleichmäßig. Dein Schritt hält von selbst.');
        if (kl === 'hart') achten.push('Aufrecht bleiben, Arme locker – mehr braucht es heute nicht.');
      }
      const ueb = (kl === 'koppel' ? [] : (WARM[F.id] || WARM.erhalten).slice(0, kl === 'hart' ? 3 : 2)).map((id) => UEB[id](F));
      return { klasse: kl, fokus: F.id, aufwaermen: ueb, minuten: ueb.length ? (kl === 'hart' ? 5 : 3) : 0, achten, warm: ueb.length ? BELEG_WARM : null };
    }
    /* Nach dem Lauf: Wie lief es bei gleichem Tempo gegen deine letzten Wochen – und hat der Schwerpunkt gegriffen?
       S: Verlauf der Einheit · C: ihre Auswertung · P: Profil ohne diese Einheit · F: Schwerpunkt · a: Athletenwerte → [Erkenntnis, …] (wie verlauf.erkenntnisse) */
    function check(S, C, P, F, a) {
      const out = []; a = a || {}; if (!C || !Array.isArray(C.tb) || !C.tb.length || /treadmill|indoor|virtual/.test(C.typ_garmin || '')) return out;
      const sg = (x, n) => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x).toFixed(n || 0).replace('.', ',');
      if (P && P.fach && P.fach.length && C.aufbau !== 'intervalle') { // Intervalle: zu viel Antritt und Abbremsen für einen fairen Vergleich
        const B = {}; P.fach.forEach((x) => { B[x.f] = x; });
        const D = gleichesTempo(B, sammeln([C]), 120);
        if (D && (D.kad != null || D.gct != null)) {
          const teil = []; if (D.kad != null) teil.push('Schrittfrequenz ' + sg(D.kad)); if (D.gct != null) teil.push('Bodenkontakt ' + sg(D.gct) + ' ms'); if (D.vo != null) teil.push('Auf und ab ' + sg(D.vo, 1) + ' cm');
          const besser = (D.kad != null && D.kad >= 3) || (D.gct != null && D.gct <= -8), schlechter = (D.kad != null && D.kad <= -3) || (D.gct != null && D.gct >= 8); // darunter: Tagesrauschen der Uhr
          out.push({ id: 'technik', prio: besser || schlechter ? 3 : 6, ton: besser && !schlechter ? 'gut' : schlechter && !besser ? 'hinweis' : 'neutral', titel: besser && !schlechter ? 'Technik besser als in den letzten Wochen' : schlechter && !besser ? 'Technik schwächer als in den letzten Wochen' : 'Technik wie in den letzten Wochen',
            text: 'Bei gleichem Tempo gegen deine Läufe der letzten zwölf Wochen (' + Math.round(D.s / 60) + ' min vergleichbar): ' + teil.join(', ') + '.' + (schlechter && !besser ? ' Das passt zu müden Beinen – ein Tag sagt wenig, die Richtung über Wochen zählt.' : ''), tipp: '', quelle: '', beleg: '' });
        }
      }
      const X = verlauf.reiheVonX(S), Z = F && F.zielKad;
      if (X && X.cad && Z && C.aufbau !== 'intervalle' && C.typ !== 'qualitaet') { // Schwerpunkt Schrittfrequenz: Anteil der lockeren Laufzeit im Zielbereich – nur in lockeren Läufen, harte Einheiten bleiben frei davon
        const G = verlauf.steigungen(X), vt1 = +a.vt1_pace_s_km > 0 ? +a.vt1_pace_s_km : null; let ges = 0, drin = 0, sum = 0;
        for (let i = 1; i < X.n; i++) {
          const w = Math.min(15, X.t[i] - X.t[i - 1]), v = X.v ? X.v[i] : null, c = X.cad[i]; if (!(w > 0) || v == null || v < 2 || !(c >= 130)) continue;
          if (vt1 && 1000 / v < vt1 - 12) continue; if (G && G[i] != null && Math.abs(G[i]) > 3) continue;
          ges += w; sum += c * w; if (c >= Z[0]) drin += w;
        }
        if (ges >= 300) {
          const pct = Math.round((100 * drin) / ges);
          out.push({ id: 'fokus', prio: 2, ton: pct >= 60 ? 'gut' : pct >= 20 ? 'neutral' : 'hinweis', titel: 'Schwerpunkt Schrittfrequenz: ' + pct + ' % im Zielbereich',
            text: 'Ziel sind mindestens ' + Z[0] + ' Schritte pro Minute im lockeren Tempo. Heute lagst du ' + Math.round(drin / 60) + ' von ' + Math.round(ges / 60) + ' Minuten darüber, im Schnitt bei ' + Math.round(sum / ges) + '.',
            tipp: pct >= 60 ? 'Die neue Frequenz sitzt fast. Noch zwei, drei Wochen, dann ist sie Gewohnheit.' : pct >= 20 ? 'Es kommt. Verlängere die Takt-Minuten Schritt für Schritt.' : 'Nimm dir für den nächsten lockeren Lauf nur die 4 × 1 Minute im Zieltakt vor – mehr nicht.', quelle: '', beleg: '' });
        }
      }
      return out;
    }
    return { profil, fokus, einheit, check, garmin, sammeln, gleichesTempo, tempoVon, UEB, WARM, KLASSE, FOKUS_NAME, BELEG_WARM };
  })();
  /* ==== Version 62: Lauftechnik – Ende ==== */

  /* ==== Version 62: Zielzeiten – Anfang ====
     Du trägst ein, was du schaffen willst (5 km, 10 km, Halbmarathon, Marathon, Sprint bis Langdistanz …). Gerechnet wird
     mit demselben Modell wie im Rennrechner, auf flacher Strecke ohne Wind: Schwimmen aus der CSS, Rad aus FTP und
     Aerodynamik (Martin et al., J Appl Biomech 1998), Laufen aus dem Schwellentempo – je Distanz mit dem Intensitätsband
     aus dem Katalog (calcs.js TF_DISTANZEN).
       Stand heute     Zeit in der Mitte des Bands; Spanne vom unteren zum oberen Ende
       Lücke           Stand heute − Ziel
       Was fehlt       der Faktor x, um den CSS-Tempo, FTP und Schwellentempo gemeinsam wachsen müssen, damit die Zeit passt
       Hebel           wie viele Sekunden 1 % mehr in jeder Disziplin bringt; beim Rad dazu ein Hundertstel weniger CdA
       Machbar         x gegen den Zuwachs, den Studien für dein Niveau in dieser Zeit erwarten lassen (PROG, wie die
                       Prognose im Plan): Zuwachs = Deckel · (1 − e^(−Wochen ÷ 12)). „An einem sehr guten Tag drin“ heißt:
                       Das Ziel liegt im oberen Fünftel des heutigen Bereichs – nicht erst am äußersten Rand
     Eine Rechnung aus Schwellenwerten – kein Versprechen: Strecke, Wetter, Verpflegung und Tagesform kommen dazu. */
  const zielzeit = (function () {
    const physik = (a) => ({ cda: +a.cda_m2 || 0.3, crr: +a.crr || 0.004, m: (+a.gewicht_ref_kg || 75) + (+a.rad_kg || 10), rho: +a.luftdichte || 1.2, eta: +a.antrieb_eta || 0.976 });
    function radTempo(p, ph) { // m/s in der Ebene bei Leistung p
      const F = ph.crr * ph.m * 9.81, k = 0.5 * ph.rho * ph.cda, P = ph.eta * p; let lo = 0.3, hi = 32;
      for (let i = 0; i < 40; i++) { const v = (lo + hi) / 2; if (k * v * v * v + F * v > P) hi = v; else lo = v; }
      return (lo + hi) / 2;
    }
    const DIS = { swim: 'css', bike: 'ftp', run: 'lauf' }; // Abschnitt → Wert der Prognose
    // Zeit je Abschnitt · f: Faktoren auf { swim, bike, run } (1 = heute) · lage: 0 langsames, 0,5 Mitte, 1 schnelles Ende des Bands
    function teile(item, a, f, lage) {
      f = f || {}; a = a || {}; const u = lage == null ? 0.5 : lage, L = [], wo = (b) => b[0] + u * (b[1] - b[0]);
      for (const l of (item && item.legs) || []) {
        if (l.typ === 't1' || l.typ === 't2') { L.push({ typ: l.typ, s: l.s }); continue; }
        if (l.typ === 'swim') { const css = +a.css_s_100m; if (!(css > 0)) return null; const s = (css / (f.swim || 1) / wo(l.band)) * l.km * 10 * (l.neo ? 1.01 / 1.03 : 1); L.push({ typ: 'swim', km: l.km, s, tempo: s / (l.km * 10) }); }
        else if (l.typ === 'bike') { const ftp = +a.ftp_ref_w; if (!(ftp > 0)) return null; const B = l.band === 'profil' ? [+a.rad_if_min || 0.65, +a.rad_if_max || 0.75] : l.band, IF = wo(B), w = ftp * (f.bike || 1) * IF, v = radTempo(w, Object.assign(physik(a), f.cda ? { cda: f.cda } : {})); L.push({ typ: 'bike', km: l.km, s: (l.km * 1000) / v, w: Math.round(w), kmh: v * 3.6, IF }); }
        else if (l.typ === 'run') { const ref = l.ref === 'vt1' ? +a.vt1_pace_s_km : +a.vt2_pace_s_km; if (!(ref > 0)) return null; const pace = ref / (f.run || 1) / wo(l.band); L.push({ typ: 'run', km: l.km, s: pace * l.km, tempo: pace, ref: l.ref }); }
      }
      return L.length ? L : null;
    }
    const summe = (L) => (L ? L.reduce((s, x) => s + x.s, 0) : null);
    const arten = (item) => [...new Set(((item && item.legs) || []).map((l) => l.typ).filter((t) => DIS[t]))];
    function stand(item, a) { // → { s, schnell, langsam, teile } – oder null, wenn ein Wert fehlt (fehlt: welcher)
      const T = teile(item, a, null, 0.5); if (!T) return null;
      return { s: summe(T), schnell: summe(teile(item, a, null, 1)), gut: summe(teile(item, a, null, 0.8)), langsam: summe(teile(item, a, null, 0)), teile: T }; // gut: ein sehr guter Tag – das obere Fünftel des Bereichs
    }
    function fehlt(item, a) { // welche Werte braucht die Distanz, die im Profil noch fehlen?
      a = a || {}; const out = [];
      arten(item).forEach((t) => { if (t === 'swim' && !(+a.css_s_100m > 0)) out.push('CSS (Schwimmen)'); if (t === 'bike' && !(+a.ftp_ref_w > 0)) out.push('FTP (Rad)'); if (t === 'run') { const l = item.legs.filter((x) => x.typ === 'run'); if (l.some((x) => x.ref === 'vt1') && !(+a.vt1_pace_s_km > 0)) out.push('Tempo an der ersten Schwelle (VT1)'); if (l.some((x) => x.ref !== 'vt1') && !(+a.vt2_pace_s_km > 0)) out.push('Schwellentempo (VT2)'); } });
      return out;
    }
    function faktor(item, a, zielS) { // um wie viel alle Disziplinen gemeinsam wachsen müssen (1,04 = 4 %)
      let lo = 0.6, hi = 1.8; const z = (x) => summe(teile(item, a, { swim: x, bike: x, run: x }, 0.5));
      if (z(hi) > zielS) return null; if (z(lo) < zielS) return lo;
      for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (z(m) > zielS) lo = m; else hi = m; }
      return (lo + hi) / 2;
    }
    function hebel(item, a) { // Sekunden, die 1 % mehr je Disziplin bringt · Rad dazu: ein Hundertstel weniger CdA
      const s0 = summe(teile(item, a, null, 0.5)); if (s0 == null) return [];
      const H = arten(item).map((t) => ({ typ: t, s: s0 - summe(teile(item, a, { [t]: 1.01 }, 0.5)) }));
      if (arten(item).includes('bike')) { const c = physik(a).cda; H.push({ typ: 'cda', s: s0 - summe(teile(item, a, { cda: c - 0.01 }, 0.5)), von: c, nach: +(c - 0.01).toFixed(3) }); }
      return H.sort((x, y) => y.s - x.s);
    }
    const STUFE = { drin: 'Schon drin', knapp: 'An einem sehr guten Tag drin', realistisch: 'Realistisch', ehrgeizig: 'Ehrgeizig', sehr: 'Sehr ehrgeizig', ausser: 'In dieser Zeit außer Reichweite' };
    function machbar(item, x, wochen, niveau, knapp) { // → { stufe, name, wochen, je: [{ typ, lo, hi }] } – der knappste Wert entscheidet · knapp: am schnellen Ende des Bands reicht es schon heute
      const g = x - 1, C = PROG[niveau] || PROG.fortgeschritten, w = Math.max(0, Math.min(104, +wochen || 0)), f = 1 - Math.exp(-w / PROG_TAU);
      const je = arten(item).map((t) => ({ typ: t, lo: C[DIS[t]][0] * f, hi: C[DIS[t]][1] * f }));
      const st = (j) => (g <= 0.002 ? 'drin' : g <= j.lo ? 'realistisch' : g <= j.hi ? 'ehrgeizig' : g <= j.hi * 1.5 ? 'sehr' : 'ausser'), R = ['drin', 'realistisch', 'ehrgeizig', 'sehr', 'ausser'];
      const eng = je.slice().sort((p, q) => R.indexOf(st(q)) - R.indexOf(st(p)))[0], roh = eng ? st(eng) : 'drin', stufe = knapp && roh !== 'drin' ? 'knapp' : roh;
      return { stufe, name: STUFE[stufe], wochen: w, noetig: g, je, eng: eng ? eng.typ : null };
    }
    /* Alles zu einem Ziel → { stand, ziel_s, luecke_s, luecke_pct, x, werte (was die Schwellen dafür sein müssten), zielTeile, hebel, machbar } – oder { fehlt: […] } */
    function bewerten(o) {
      const item = o && o.item, a = (o && o.a) || {}, ziel = +o.ziel_s; if (!item || !(ziel > 0)) return null;
      const F = fehlt(item, a); if (F.length) return { fehlt: F };
      const S = stand(item, a), x = faktor(item, a, ziel), out = { stand: S, ziel_s: ziel, luecke_s: S.s - ziel, luecke_pct: (100 * (S.s - ziel)) / ziel, luecke_schnell: S.schnell - ziel, x, hebel: hebel(item, a) };
      if (x != null) {
        out.zielTeile = teile(item, a, { swim: x, bike: x, run: x }, 0.5);
        out.werte = {}; const T = arten(item);
        if (T.includes('swim')) out.werte.css = { jetzt: +a.css_s_100m, ziel: +a.css_s_100m / x, tempo: true };
        if (T.includes('bike')) out.werte.ftp = { jetzt: +a.ftp_ref_w, ziel: +a.ftp_ref_w * x };
        if (T.includes('run')) { const vt1 = item.legs.some((l) => l.typ === 'run' && l.ref === 'vt1'), ref = vt1 ? +a.vt1_pace_s_km : +a.vt2_pace_s_km; out.werte.lauf = { jetzt: ref, ziel: ref / x, tempo: true, ref: vt1 ? 'vt1' : 'vt2' }; }
        out.machbar = machbar(item, x, o.wochen == null ? 16 : o.wochen, o.niveau, S.gut <= ziel); // „an einem sehr guten Tag“: erst im oberen Fünftel des Bereichs – nicht am äußersten Rand
      }
      return out;
    }
    // Zieltempi fürs Laufen aus allen eingetragenen Zielen → [{ name, pace, key }] (für die Analyse einer Einheit)
    function lauftempi(ziele, katalog, a) {
      const out = [];
      Object.keys(ziele || {}).forEach((key) => {
        const z = ziele[key], m = /^([a-z]+)_(.+)$/.exec(key), item = m && katalog && katalog[m[1]] && katalog[m[1]].items[m[2]]; if (!item || !z || !(+z.s > 0)) return;
        const nurLauf = item.legs.every((l) => l.typ === 'run');
        if (nurLauf) { const km = item.legs.reduce((s, l) => s + l.km, 0); out.push({ key, name: item.name, pace: +z.s / km }); return; }
        const x = faktor(item, a || {}, +z.s), T = x != null ? teile(item, a || {}, { swim: x, bike: x, run: x }, 0.5) : null, r = T ? T.filter((l) => l.typ === 'run').pop() : null;
        if (r) out.push({ key, name: 'den Lauf der ' + (item.lang || item.name).replace(/ \(.*\)$/, ''), pace: r.tempo });
      });
      return out;
    }
    /* Was die Distanz verlangt – und welche Einheiten des Plans darauf einzahlen → { worauf, einheiten: [Plan-Typ], dazu: [Text] } */
    const RAT = {
      lauf_5k: { worauf: 'Auf 5 km entscheidet, wie viel Sauerstoff du aufnehmen kannst – und wie nah du an deiner Schwelle laufen kannst.', einheiten: ['vo2', 'schwelle', 'steiger'], q: 'Helgerud et al., Med Sci Sports Exerc 2007 · Seiler, IJSPP 2010' },
      lauf_10k: { worauf: '10 km läufst du knapp über deiner Schwelle. Je höher sie liegt, desto schneller bist du.', einheiten: ['schwelle', 'cruise', 'vo2'], q: 'Seiler, IJSPP 2010 · Helgerud et al., Med Sci Sports Exerc 2007' },
      lauf_hm: { worauf: 'Im Halbmarathon läufst du eine gute Stunde knapp unter der Schwelle. Schwelle und Renntempo sind die Hebel.', einheiten: ['schwelle', 'renntempo', 'lang'], q: 'Seiler, IJSPP 2010' },
      lauf_m: { worauf: 'Im Marathon zählt, wie lange du dein Tempo hältst: Grundlage, lange Läufe mit Renntempo und Verpflegung.', einheiten: ['lang_renn', 'lang', 'schwelle'], q: 'Seiler, IJSPP 2010 · Jeukendrup, Sports Med 2014' },
      tri_sprint: { worauf: 'Die Sprintdistanz läufst und fährst du an der Schwelle – kurz und hart in allen drei Disziplinen.', einheiten: ['schwelle', 'vo2', 'koppel', 'css'], q: 'Seiler, IJSPP 2010' },
      tri_od: { worauf: 'Auf der olympischen Distanz fährst du knapp unter der Schwelle und läufst danach 10 km an ihr. Schwelle auf dem Rad und Koppelläufe sind die Hebel.', einheiten: ['schwelle', 'sweetspot', 'koppel', 'css'], q: 'Seiler, IJSPP 2010' },
      tri_md: { worauf: 'Auf der Mitteldistanz entscheidet das Rad, wie du läufst: gleichmäßig im Zielbereich fahren, dann einen Halbmarathon an der ersten Schwelle.', einheiten: ['lang', 'renntempo', 'koppel', 'css'], q: 'Jeukendrup, Sports Med 2014' },
      tri_ld: { worauf: 'Die Langdistanz gewinnt, wer auf dem Rad geduldig bleibt und genug isst. Der Marathon wird auf dem Rad vorbereitet.', einheiten: ['lang', 'lang_renn', 'koppel', 'css'], q: 'Jeukendrup, Sports Med 2014' },
    };
    const rat = (key) => RAT[key] || (/^rad_/.test(key) ? { worauf: 'Im Zeitfahren zählen Leistung an der Schwelle und Aerodynamik.', einheiten: ['schwelle', 'sweetspot', 'vo2'], q: 'Seiler, IJSPP 2010' } : /^schwimmen_/.test(key) ? { worauf: 'Im Wasser zählen Technik und dein Tempo an der Schwelle (CSS).', einheiten: ['css', 'technik', 'zugkraft'], q: '' } : { worauf: 'Hier zählen Schwelle und Wechsel zwischen den Disziplinen.', einheiten: ['schwelle', 'koppel'], q: '' });
    return { teile, stand, fehlt, faktor, hebel, machbar, bewerten, lauftempi, rat, radTempo, STUFE, DIS };
  })();
  /* ==== Version 62: Zielzeiten – Ende ==== */

  /* ==== Version 65: Deutung einer Einheit – Anfang ====
     Was eine Einheit bedeutet – in Worten, mit Zahlen und einer Richtung. Ohne Darstellung, im Browser und auf dem Server.
       Trainingseffekt  Garmins Wert von 0 bis 5 (Firstbeat: aus dem höchsten Sauerstoff-Nachverbrauch der Einheit, bezogen auf
                        deinen Trainingsstand). Sechs Stufen, jede genau 1 breit: 3,2 heißt „verbessernd, unteres Drittel“.
                        Dazu Garmins eigene Meldung (Kennung → Satz), der Hauptnutzen (sieben Etiketten in drei Kanälen:
                        niedrig aerob, hoch aerob, anaerob) und der übliche Rahmen je Art der Einheit.
       Wetter           Stundenwerte von Open-Meteo → Mittel über die Zeit der Einheit. Wirkung: beim Laufen Hitze und Kälte
                        über die geschätzte WBGT im Schatten (Feuchtkugel nach Stull 2011; 0,4 % je Grad über 15 °C, 0,3 % je
                        Grad unter 7,5 °C – Mantzios et al. 2022), Wind nach Pugh 1971 (Mehrbedarf ∝ Anströmung²); auf dem Rad
                        Luftdichte und Wind mit dem Radmodell der App (Martin et al. 1998). Der Wind in 10 m Höhe zählt auf
                        Körperhöhe zur Hälfte. Alles Schätzungen aus Modellwetter – keine Messung an deiner Strecke.
       Fazit            ordnet, was die Auswertung gefunden hat: richtig gemacht · nicht rund · fürs Rennen · nächstes Mal ·
                        beibehalten – dazu, was für ein Urteil noch fehlt.
       VO2max           erkennt Pausen im Training und beschreibt, wie sich die Schätzung davor, danach und jetzt verhält. */
  const deutung = (function () {
    const zahl = (x) => (x == null || x === '' || !isFinite(+x) ? null : +x);
    const dz = (x, n) => (+x).toFixed(n == null ? 1 : n).replace('.', ',');
    const ms2 = (s) => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const stunden = (min) => (min >= 60 ? Math.floor(min / 60) + ':' + String(Math.round(min % 60)).padStart(2, '0') + ' h' : Math.round(min) + ' min');
    const pct = (x) => Math.round(100 * x);
    const rad = (g) => (g * Math.PI) / 180;

    /* ---------- Trainingseffekt ---------- */
    const TE_STUFEN = [
      { id: 'kein', von: 0, bis: 1, name: 'kein Nutzen', aer: 'Zu kurz oder zu locker, um deine Ausdauer zu bewegen.', ana: 'Kein anaerober Reiz – bei gleichmäßigen Einheiten normal.' },
      { id: 'gering', von: 1, bis: 2, name: 'geringer Nutzen', aer: 'Hilft bei der Erholung. Dauert die Einheit länger als 40 Minuten, baut auch das Grundlage auf.', ana: 'Ein paar kurze, harte Stellen – zu wenig für eine Wirkung.' },
      { id: 'erhaltend', von: 2, bis: 3, name: 'erhaltend', aer: 'Hält deine Ausdauer auf dem Stand. Aus solchen Einheiten besteht der größte Teil einer guten Woche.', ana: 'Hält deine Fähigkeit für kurze, harte Belastungen.' },
      { id: 'verbessernd', von: 3, bis: 4, name: 'verbessernd', aer: 'Fordert mehr, als dein Körper gewohnt ist. Kommen solche Einheiten regelmäßig, wächst die Ausdauer.', ana: 'Verbessert Spitzenleistung und Stehvermögen bei sehr harter Belastung.' },
      { id: 'stark', von: 4, bis: 5, name: 'stark verbessernd', aer: 'Ein großer Reiz. Ein- bis zweimal pro Woche reicht – mit genug Erholung danach.', ana: 'Ein großer anaerober Reiz – selten einsetzen, danach erholen.' },
      { id: 'ueber', von: 5, bis: 5, name: 'überlastend', aer: 'Mehr, als dein Körper im Moment verarbeiten kann. Nur selten – und danach zusätzliche Erholungstage.', ana: 'Überlastend – danach zusätzliche Erholungstage.' },
    ];
    // Stufe und Lage im Band: 3,2 → verbessernd, Lage 0,2 (unteres Drittel)
    function teStufe(x) {
      const w = zahl(x); if (w == null) return null;
      const v = Math.round(clamp(w, 0, 5) * 10) / 10, i = v >= 5 ? 5 : Math.floor(v), S = TE_STUFEN[i], lage = i === 5 ? 1 : +(v - S.von).toFixed(2);
      return { i, id: S.id, name: S.name, von: S.von, bis: S.bis, wert: v, lage, drittel: i === 5 ? null : lage < 0.34 ? 'unten' : lage < 0.67 ? 'mitte' : 'oben' };
    }
    function teLage(S) {
      if (!S || S.i === 0) return ''; if (S.i === 5) return 'am oberen Ende der Skala';
      const vor = S.i > 0 ? TE_STUFEN[S.i - 1].name : null, nach = TE_STUFEN[S.i + 1].name;
      return S.drittel === 'unten' ? (vor ? 'unteres Drittel – knapp über „' + vor + '“' : 'unteres Drittel') : S.drittel === 'mitte' ? 'Mitte des Bands' : 'oberes Drittel – nah an „' + nach + '“';
    }
    const teText = (S, art) => (S ? TE_STUFEN[S.i][art === 'ana' ? 'ana' : 'aer'] : '');
    // Garmins Meldung zur Einheit: „IMPROVING_AEROBIC_BASE_8“ → „verbessert deine aerobe Grundlage“
    const TE_GRAD = [['HIGHLY_IMPROVING', 'verbessert stark'], ['HIGHLY_IMPACTING', 'wirkt stark auf'], ['IMPROVING', 'verbessert'], ['IMPACTING', 'wirkt auf'], ['MAINTAINING', 'erhält'], ['MINOR', 'geringer'], ['NO', 'kein'], ['OVERREACHING', 'überlastend'], ['RECOVERY', 'Erholung']];
    const TE_ZIEL = { AEROBIC_BASE: 'deine aerobe Grundlage', AEROBIC_FITNESS: 'deine aerobe Fitness', AEROBIC_ENDURANCE: 'deine aerobe Ausdauer', LACTATE_THRESHOLD: 'deine Laktatschwelle', VO2_MAX: 'deine VO2max', TEMPO: 'dein Tempo', ANAEROBIC_BASE: 'deine anaerobe Grundlage',
      ANAEROBIC_CAPACITY_AND_POWER: 'anaerobe Kapazität und Kraft', ANAEROBIC_CAPACITY_AND_SPEED: 'anaerobe Kapazität und Tempo', ANAEROBIC_CAPACITY: 'deine anaerobe Kapazität', ANAEROBIC_POWER: 'deine anaerobe Kraft', FAST_FORCE_PRODUCTION: 'die schnelle Kraftentfaltung', ECONOMY_AND_ANAEROBIC_BASE: 'Ökonomie und anaerobe Grundlage', SPEED: 'dein Tempo auf kurzen Strecken' };
    function teMeldung(code) {
      const c = String(code || '').toUpperCase().replace(/_\d+$/, ''); if (!c) return null;
      const g = TE_GRAD.find(([k]) => c === k || c.indexOf(k + '_') === 0); if (!g) return null;
      const rest = c === g[0] ? '' : c.slice(g[0].length + 1);
      if (g[0] === 'OVERREACHING' || g[0] === 'RECOVERY') return { grad: g[0], text: g[1] };
      if (g[0] === 'NO' || g[0] === 'MINOR') return { grad: g[0], text: g[1] + (/FAST_FORCE/.test(rest) ? ' Nutzen für die schnelle Kraft' : /ANAEROBIC/.test(rest) ? ' anaerober Nutzen' : ' aerober Nutzen') };
      const ziel = TE_ZIEL[rest]; if (!ziel) return null;
      return { grad: g[0], ziel: rest, text: g[0] === 'HIGHLY_IMPROVING' ? 'verbessert ' + ziel + ' stark' : g[1] + ' ' + ziel };
    }
    // Garmins Hauptnutzen: sieben Etiketten, drei Kanäle des Belastungsfokus
    const TE_KANAL = { niedrig: 'niedrig aerob', hoch: 'hoch aerob', anaerob: 'anaerob' };
    const TE_ETIKETT = {
      RECOVERY: { id: 'erholung', name: 'Erholung', kanal: 'niedrig', text: 'Leicht genug, um die Erholung zu fördern.' },
      AEROBIC_BASE: { id: 'grundlage', name: 'Grundlage', kanal: 'niedrig', text: 'Gleichmäßige Arbeit im lockeren bis mäßigen Bereich – das Fundament.' },
      TEMPO: { id: 'tempo', name: 'Tempo', kanal: 'hoch', text: 'Längere Zeit zügig, noch unter der Schwelle.' },
      LACTATE_THRESHOLD: { id: 'schwelle', name: 'Schwelle', kanal: 'hoch', text: 'Lange genug an der Schwelle, um sie zu verschieben.' },
      VO2MAX: { id: 'vo2', name: 'VO2max', kanal: 'hoch', text: 'Lange genug nah am Maximum deiner Sauerstoffaufnahme. Das beschreibt den Reiz dieser Einheit – gemessen wurde deine VO2max dabei nicht.' },
      ANAEROBIC_CAPACITY: { id: 'anaerob', name: 'Anaerob', kanal: 'anaerob', text: 'Wiederholte harte Abschnitte von 10 bis 120 Sekunden.' },
      SPEED: { id: 'sprint', name: 'Sprint', kanal: 'anaerob', text: 'Sehr kurze, maximale Antritte.' },
    };
    TE_ETIKETT.SPRINT = TE_ETIKETT.SPEED;
    const teEtikett = (label) => TE_ETIKETT[String(label || '').toUpperCase()] || null;
    // Üblicher Rahmen je Art der Einheit: [aerob von, aerob bis, anaerob höchstens] – aus den Stufen: Erholung unter 2, Grundlage erhaltend, Qualität verbessernd
    const TE_SOLL = { erholung: [1, 1.9, 0.9], grundlage: [2, 2.9, 0.9], lang: [2.5, 3.9, 0.9], tempo: [3, 3.9, 1.9], schwelle: [3, 4.4, 2.4], vo2: [3.5, 4.9, 3.9], anaerob: [2.5, 4.4, 4.9], renntempo: [3, 3.9, 1.4] };
    const TE_NAME = { erholung: 'eine Erholungseinheit', grundlage: 'eine Grundlageneinheit', lang: 'eine lange Einheit', tempo: 'eine Tempoeinheit', schwelle: 'eine Schwelleneinheit', vo2: 'VO2max-Intervalle', anaerob: 'eine anaerobe Einheit', renntempo: 'eine Renntempo-Einheit' };
    const PLAN_REIZ = { regeneration: 'erholung', opener: 'erholung', laufgehen: 'erholung', locker: 'grundlage', steiger: 'grundlage', lauf_abc: 'grundlage', kadenz: 'grundlage', technik: 'grundlage', beine: 'grundlage', ausdauer: 'grundlage', freiwasser: 'grundlage', zugkraft: 'grundlage',
      lang: 'lang', lang_berg: 'lang', lang_progressiv: 'lang', tempo: 'tempo', progressiv: 'tempo', fahrtspiel: 'tempo', mittel: 'tempo', schwelle: 'schwelle', cruise: 'schwelle', sweetspot: 'schwelle', ueber_unter: 'schwelle', berg: 'schwelle', css: 'schwelle', pyramide: 'schwelle', tempowechsel: 'schwelle', aero: 'schwelle',
      vo2: 'vo2', huegel: 'vo2', test: 'vo2', hart: 'vo2', sprint: 'anaerob', renntempo: 'renntempo', lang_renn: 'renntempo', koppel: 'renntempo', rennsim: 'renntempo', renn: 'renntempo' };
    const teSoll = (reiz) => (TE_SOLL[reiz] ? { von: TE_SOLL[reiz][0], bis: TE_SOLL[reiz][1], ana: TE_SOLL[reiz][2], name: TE_NAME[reiz], reiz } : null);
    /* Alles zum Trainingseffekt einer Einheit.
       o: { aer, ana, label, msgA, msgB, min, reiz (Kennung des gemessenen Hauptreizes), plan (Typ der geplanten Einheit oder null),
            hist: [{ aer, reiz }] (dieselbe Sportart, 12 Wochen davor), warm (true: es war warm), zurueck (Wochen seit einer Trainingspause oder null) } */
    function teDeutung(o) {
      o = o || {}; const A = teStufe(o.aer), B = teStufe(o.ana); if (!A && !B) return null;
      const aus = { aer: A ? Object.assign({ text: teText(A, 'aer'), lageText: teLage(A) }, A) : null, ana: B ? Object.assign({ text: teText(B, 'ana'), lageText: teLage(B) }, B) : null };
      const E = teEtikett(o.label), ma = teMeldung(o.msgA), mb = teMeldung(o.msgB);
      aus.garmin = E || ma || mb ? { etikett: E, kanal: E ? TE_KANAL[E.kanal] : null, a: ma ? ma.text : null, b: mb ? mb.text : null } : null;
      const planReiz = o.plan ? PLAN_REIZ[o.plan] || null : null, soll = teSoll(planReiz || o.reiz);
      aus.erwartet = soll ? Object.assign({ aus: planReiz ? 'plan' : 'reiz' }, soll) : null;
      aus.passt = null; aus.urteil = null; aus.hinweise = [];
      if (soll && A) {
        // Bis zwei Zehntel neben dem Rahmen gilt als „knapp daneben“ – so genau ist die Schätzung der Uhr nicht.
        const a = A.wert, ruhig = ['erholung', 'grundlage', 'lang'].includes(soll.reiz), rahmen = dz(soll.von) + ' bis ' + dz(soll.bis), basis = 'Aerob ' + dz(a) + ' – für ' + soll.name + ' sind ' + rahmen + ' üblich.';
        const pause = o.zurueck != null && o.zurueck <= 8, wochen = pause ? (o.zurueck <= 1 ? 'einer Woche' : o.zurueck + ' Wochen') : '';
        aus.passt = a > soll.bis ? 'drueber' : a < soll.von ? 'drunter' : 'drin';
        aus.knapp = aus.passt === 'drueber' ? a <= soll.bis + 0.2001 : aus.passt === 'drunter' ? a >= soll.von - 0.2001 : false;
        const nachPause = aus.passt === 'drueber' && ruhig && pause && !aus.knapp && a <= soll.bis + 1.0001;
        if (a >= 5) aus.urteil = { ton: 'achtung', titel: 'Überlastend laut Uhr', text: 'Aerob ' + dz(a) + ' – das Ende der Skala. Solche Einheiten brauchen zusätzliche Erholungstage.' };
        else if (aus.passt === 'drin') aus.urteil = { ton: 'gut', titel: planReiz ? 'Wirkung wie geplant' : 'Wirkung passt zur Einheit', text: basis };
        else if (aus.knapp) aus.urteil = { ton: 'neutral', titel: aus.passt === 'drueber' ? 'Knapp über dem üblichen Rahmen' : 'Knapp unter dem üblichen Rahmen', text: basis + ' So knapp daneben bedeutet das nichts.' };
        else if (nachPause) aus.urteil = { ton: 'neutral', titel: 'Nach der Pause ein größerer Reiz', text: basis + ' Du bist erst seit ' + wochen + ' wieder im Training: Die Uhr misst jede Einheit an deinem Trainingsstand – dieselbe Einheit fordert dich gerade mehr als vor der Pause.' };
        else if (aus.passt === 'drueber') aus.urteil = { ton: ruhig ? 'hinweis' : 'neutral', titel: ruhig ? 'Fordernder als für die Einheit üblich' : 'Am oberen Rand', text: basis + (ruhig ? ' Laut Uhr hat die Einheit mehr gekostet, als sie sollte.' : ' Ein großer Reiz – plane die Erholung danach ein.') };
        else if (ruhig) aus.urteil = { ton: 'neutral', titel: 'Sehr locker', text: basis + ' Für die Erholung in Ordnung.' };
        else if (planReiz) aus.urteil = { ton: 'hinweis', titel: 'Reiz kleiner als üblich', text: basis + ' Die harten Teile waren zu kurz oder zu locker – oder dein Puls kam nicht hoch genug.' };
        else aus.urteil = { ton: 'neutral', titel: 'Laut Uhr ein kleinerer Reiz', text: basis + ' Deine Zonen zeigen mehr als dein Puls: Die fordernden Abschnitte waren kurz – oder der Puls kam nicht hoch.' }; // ohne Plan: zwei Maßstäbe, kein Fehler
        if (B && B.wert > soll.ana && ruhig) aus.hinweise.push('Anaerob ' + dz(B.wert) + ': In der Einheit steckten harte Spitzen – Antritte, Hügel oder Sprints. An lockeren Tagen kosten sie Erholung.');
        if (aus.passt === 'drueber' && ruhig) {
          if (pause && !nachPause) aus.hinweise.push('Du bist erst seit ' + wochen + ' wieder im Training: Die Uhr misst jede Einheit an deinem Trainingsstand – nach einer Pause fällt dieselbe Einheit höher aus.');
          if (o.warm) aus.hinweise.push('Es war warm: Bei Hitze steigt der Puls bei gleichem Tempo – und mit ihm der Trainingseffekt.');
        }
      }
      if (A && o.min >= 90 && A.wert < 3) aus.hinweise.push('Bei lockerem Tempo wächst der Wert nur langsam, auch über Stunden. Er schätzt die Wirkung auf deine maximale Sauerstoffaufnahme – nicht, was lange Einheiten für Ausdauer und Haltbarkeit bringen. Für lange Rennen bleiben sie zentral.');
      const H = (o.hist || []).map((h) => ({ aer: zahl(h.aer), reiz: h.reiz })).filter((h) => h.aer != null);
      if (A && H.length >= 4) {
        const darunter = H.filter((h) => h.aer < A.wert - 0.049).length, G = o.reiz ? H.filter((h) => h.reiz === o.reiz) : [];
        aus.vergleich = { n: H.length, darunter, anteil: Math.round((100 * darunter) / H.length), median: +median(H.map((h) => h.aer)).toFixed(1), gleiche: G.length >= 3 ? { n: G.length, median: +median(G.map((h) => h.aer)).toFixed(1) } : null };
      } else aus.vergleich = null;
      aus.baender = TE_STUFEN.map((S, i) => H.filter((h) => teStufe(h.aer).i === i).length);
      return aus;
    }
    // Bilanz über mehrere Einheiten: wie oft welche Stufe, welcher Kanal · L: [{ aer, label }]
    function teBilanz(L) {
      const E = (L || []).filter((e) => zahl(e.aer) != null), b = TE_STUFEN.map(() => 0), k = { niedrig: 0, hoch: 0, anaerob: 0 }; let mitEtikett = 0;
      E.forEach((e) => { b[teStufe(e.aer).i]++; const t = teEtikett(e.label); if (t) { k[t.kanal]++; mitEtikett++; } });
      return { n: E.length, baender: b, kanal: k, mitEtikett, anteil: mitEtikett ? { niedrig: Math.round((100 * k.niedrig) / mitEtikett), hoch: Math.round((100 * k.hoch) / mitEtikett), anaerob: Math.round((100 * k.anaerob) / mitEtikett) } : null };
    }

    /* ---------- Wetter zur Einheit (Open-Meteo) ---------- */
    const WX_STD = ['temperature_2m', 'relative_humidity_2m', 'dew_point_2m', 'apparent_temperature', 'precipitation', 'weather_code', 'cloud_cover', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'shortwave_radiation', 'surface_pressure', 'is_day'];
    const WX_NEU = 'https://api.open-meteo.com/v1/forecast', WX_ALT = 'https://historical-forecast-api.open-meteo.com/v1/forecast', WX_TAGE = 92;
    const zelle = (x) => Math.round(x * 10) / 10; // 0,1 Grad: rund 11 km von Nord nach Süd – genauer rechnen die Wettermodelle ohnehin nicht
    const tagUtc = (t) => new Date(t).toISOString().slice(0, 10);
    /* Welche Abfragen braucht es? E: [{ id, lat, lon, hoehe, t0, t1 }] (Zeiten in ms, UTC) → Gruppen je Rasterzelle und Höhenband.
       Bis 92 Tage zurück deckt eine Abfrage alle Einheiten der Zelle ab (past_days); ältere fragen ihren Tag einzeln ab. */
    function wetterGruppen(E, jetzt) {
      const G = new Map(), aus = [];
      (E || []).forEach((e) => {
        const lat = zahl(e.lat), lon = zahl(e.lon); if (lat == null || lon == null || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !(e.t1 > e.t0) || e.t0 > jetzt) return;
        const h = zahl(e.hoehe), key = zelle(lat).toFixed(1) + '|' + zelle(lon).toFixed(1) + '|' + (h == null ? 'x' : Math.round(h / 200));
        if (jetzt - e.t0 <= (WX_TAGE - 1) * DAY) { const g = G.get(key) || { art: 'neu', lat: zelle(lat), lon: zelle(lon), hoehen: [], ids: [], t0: e.t0 }; g.ids.push(String(e.id)); if (h != null) g.hoehen.push(h); g.t0 = Math.min(g.t0, e.t0); G.set(key, g); }
        else aus.push({ art: 'alt', lat: zelle(lat), lon: zelle(lon), hoehen: h == null ? [] : [h], ids: [String(e.id)], von: tagUtc(e.t0), bis: tagUtc(e.t1 + 3600e3) }); // die Stunde nach dem Ende gehört dazu (Einheiten kurz vor Mitternacht)
      });
      const fertig = (g) => { const h = median(g.hoehen); const o = { art: g.art, lat: g.lat, lon: g.lon, hoehe: h == null ? null : Math.round(h / 10) * 10, ids: g.ids }; if (g.art === 'neu') o.tage = clamp(Math.ceil((jetzt - g.t0) / DAY) + 1, 1, WX_TAGE); else { o.von = g.von; o.bis = g.bis; } return o; };
      return [...G.values()].map(fertig).concat(aus.map(fertig));
    }
    function wetterUrl(g) {
      const q = ['latitude=' + g.lat.toFixed(1), 'longitude=' + g.lon.toFixed(1)]; if (g.hoehe != null) q.push('elevation=' + g.hoehe);
      q.push('hourly=' + WX_STD.join(','), 'daily=sunrise,sunset', 'timezone=GMT');
      if (g.art === 'alt') q.push('start_date=' + g.von, 'end_date=' + g.bis); else q.push('past_days=' + g.tage, 'forecast_days=2'); // morgen mit abfragen: eine Einheit bis kurz vor Mitternacht (Weltzeit) braucht die Stunde danach
      return (g.art === 'alt' ? WX_ALT : WX_NEU) + '?' + q.join('&');
    }
    const zeitUtc = (s) => Date.parse(String(s).length <= 16 ? s + ':00Z' : /Z$|[+-]\d\d:?\d\d$/.test(s) ? s : s + 'Z');
    const r1 = (x, n) => (x == null || !isFinite(x) ? null : +(+x).toFixed(n == null ? 1 : n));
    /* Aus der Antwort von Open-Meteo (Stundenwerte in UTC) das Wetter einer Einheit: Mittel über ihre Zeit, Wind als Vektor,
       Niederschlag als Summe, Böen als Höchstwert, dazu die Stunden um die Einheit herum (für Wind je Abschnitt).
       o: { t0, t1 (ms, UTC), tz (Minuten: Ortszeit − UTC), hoehe } → wx oder null, wenn die Stunden die Einheit nicht abdecken */
    function wetterAus(j, o) {
      const H = j && j.hourly, Z = H && Array.isArray(H.time) ? H.time : null; if (!Z || Z.length < 2 || !o || !(o.t1 > o.t0)) return null;
      const T = Z.map(zeitUtc), n = T.length; if (T.some((t) => !isFinite(t)) || o.t0 < T[0] || o.t1 > T[n - 1]) return null;
      const wert = (k, i) => (H[k] && H[k][i] != null && isFinite(+H[k][i]) ? +H[k][i] : null);
      let i0 = 0; while (i0 < n - 2 && T[i0 + 1] <= o.t0) i0++;
      const bei = (k, t) => { let i = i0; while (i < n - 2 && T[i + 1] <= t) i++; const a = wert(k, i), b = wert(k, i + 1); if (a == null) return b; if (b == null) return a; return a + clamp((t - T[i]) / (T[i + 1] - T[i]), 0, 1) * (b - a); };
      const m = Math.max(2, Math.min(90, Math.ceil((o.t1 - o.t0) / 600e3) + 1)), P = []; for (let k = 0; k < m; k++) P.push(o.t0 + ((o.t1 - o.t0) * k) / (m - 1));
      const schnitt = (k) => { const v = P.map((t) => bei(k, t)).filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
      let u = 0, v = 0, ws = 0, wn = 0; P.forEach((t) => { const s = bei('wind_speed_10m', t), d = windRichtung(H, T, n, t, i0); if (s == null || d == null) return; u += s * Math.sin(rad(d)); v += s * Math.cos(rad(d)); ws += s; wn++; });
      let regen = 0, boe = null, code = null, sr = 0, srw = 0; const st = [];
      for (let i = i0; i < n; i++) {
        const ueber = Math.min(T[i], o.t1) - Math.max(T[i] - 3600e3, o.t0);
        if (ueber > 0) { // die Stunde bis T[i] überschneidet die Einheit: Summen und Höchstwerte gelten für die Stunde davor
          const f = ueber / 3600e3, r = wert('precipitation', i), b = wert('wind_gusts_10m', i), c = wert('weather_code', i), s = wert('shortwave_radiation', i);
          if (r != null) regen += r * f; if (b != null && (boe == null || b > boe)) boe = b; if (c != null && (code == null || c > code)) code = c; if (s != null) { sr += s * ueber; srw += ueber; }
        }
        if (T[i] >= o.t0 - 3600e3 && T[i] <= o.t1 + 3600e3 && st.length < 16) { const t = wert('temperature_2m', i), s = wert('wind_speed_10m', i), d = wert('wind_direction_10m', i), r = wert('precipitation', i); if (t != null) st.push([Math.round((T[i] - o.t0) / 60e3), r1(t), s == null ? null : Math.round(s), d == null ? null : Math.round(d), r == null ? 0 : r1(r)]); }
        if (T[i] > o.t1 + 3600e3) break;
      }
      const wx = { v: 1, t: r1(schnitt('temperature_2m')), ta: r1(bei('temperature_2m', o.t0)), te: r1(bei('temperature_2m', o.t1)), tf: r1(schnitt('apparent_temperature')), td: r1(schnitt('dew_point_2m')), rh: r1(schnitt('relative_humidity_2m'), 0),
        w: wn ? r1(ws / wn) : null, wb: boe == null ? null : Math.round(boe), wr: wn && (u || v) ? Math.round((Math.atan2(u, v) * 180) / Math.PI + 360) % 360 : null, r: r1(regen), cl: r1(schnitt('cloud_cover'), 0), sr: srw ? Math.round(sr / srw) : null, p: r1(schnitt('surface_pressure'), 0), c: code, tag: r1(schnitt('is_day'), 2), st };
      if (wx.t == null) return null;
      const tz = (zahl(o.tz) || 0) * 60e3, lokalTag = tagUtc(o.t0 + tz), D = j.daily || {}, sonne = (L) => (Array.isArray(L) ? L.map(zeitUtc).filter((t) => isFinite(t) && tagUtc(t + tz) === lokalTag)[0] : null);
      const auf = sonne(D.sunrise), unter = sonne(D.sunset), minuten = (t) => Math.round((((t + tz) % DAY) + DAY) % DAY / 60e3);
      if (auf != null && unter != null && unter > auf) { wx.auf = minuten(auf); wx.unter = minuten(unter); wx.dunkel = Math.round(((o.t1 - o.t0) - Math.max(0, Math.min(o.t1, unter) - Math.max(o.t0, auf))) / 60e3); }
      const h = zahl(o.hoehe) != null ? zahl(o.hoehe) : zahl(j.elevation); if (h != null) wx.h = Math.round(h);
      Object.keys(wx).forEach((k) => { if (wx[k] == null) delete wx[k]; });
      return wx;
    }
    function windRichtung(H, T, n, t, i0) { // Windrichtung zur Zeit t: zwischen zwei Stunden über den Vektor gemittelt (350° und 10° ergeben 0°, nicht 180°)
      const A = H.wind_direction_10m; if (!A) return null; let i = i0; while (i < n - 2 && T[i + 1] <= t) i++;
      const a = A[i], b = A[i + 1]; if (a == null || !isFinite(+a)) return b == null ? null : +b; if (b == null || !isFinite(+b)) return +a;
      const f = clamp((t - T[i]) / (T[i + 1] - T[i]), 0, 1), x = (1 - f) * Math.sin(rad(+a)) + f * Math.sin(rad(+b)), y = (1 - f) * Math.cos(rad(+a)) + f * Math.cos(rad(+b));
      return x || y ? ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360 : +a;
    }
    // Was der Server annimmt: nur bekannte Felder, jede Zahl im plausiblen Bereich → bereinigte Kopie oder null
    const WX_FELD = { t: [-70, 65], ta: [-70, 65], te: [-70, 65], tf: [-80, 70], td: [-80, 45], rh: [0, 100], w: [0, 300], wb: [0, 400], wr: [0, 360], r: [0, 600], cl: [0, 100], sr: [0, 1500], p: [300, 1100], c: [0, 99], tag: [0, 1], auf: [0, 1440], unter: [0, 1440], dunkel: [0, 3000], h: [-500, 9000] };
    function wetterSauber(x) {
      if (!x || typeof x !== 'object' || Array.isArray(x) || x.v !== 1) return null;
      const o = { v: 1 }; for (const k of Object.keys(WX_FELD)) { const v = x[k]; if (v == null) continue; if (typeof v !== 'number' || !isFinite(v) || v < WX_FELD[k][0] || v > WX_FELD[k][1]) return null; o[k] = Math.round(v * 100) / 100; }
      if (o.t == null) return null;
      if (x.st != null) {
        if (!Array.isArray(x.st) || x.st.length > 16) return null;
        const G = [[-180, 3000], [-70, 65], [0, 300], [0, 360], [0, 200]];
        o.st = []; for (const z of x.st) { if (!Array.isArray(z) || z.length !== 5) return null; const q = z.map((v, i) => (v == null && (i === 2 || i === 3) ? null : typeof v === 'number' && isFinite(v) && v >= G[i][0] && v <= G[i][1] ? Math.round(v * 10) / 10 : undefined)); if (q.includes(undefined)) return null; o.st.push(q); }
      }
      return o;
    }
    const RICHTUNG = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'], RICHTUNG_KURZ = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
    const sektor = (g) => Math.round((((g % 360) + 360) % 360) / 45) % 8;
    const richtung = (g) => RICHTUNG[sektor(g)];
    const WIND_WORT = [[6, 'kaum Wind'], [12, 'leichte Brise'], [20, 'schwache Brise'], [29, 'mäßiger Wind'], [39, 'frischer Wind'], [50, 'starker Wind'], [62, 'steifer Wind'], [1e9, 'Sturm']];
    const windWort = (kmh) => WIND_WORT.find(([g]) => kmh < g)[1];
    const CODE_WORT = { 0: 'klar', 1: 'überwiegend klar', 2: 'teils bewölkt', 3: 'bedeckt', 45: 'Nebel', 48: 'Nebel mit Reif', 51: 'leichter Nieselregen', 53: 'Nieselregen', 55: 'starker Nieselregen', 56: 'gefrierender Nieselregen', 57: 'gefrierender Nieselregen', 61: 'leichter Regen', 63: 'Regen', 65: 'starker Regen', 66: 'gefrierender Regen', 67: 'gefrierender Regen',
      71: 'leichter Schneefall', 73: 'Schneefall', 75: 'starker Schneefall', 77: 'Schneegriesel', 80: 'leichte Schauer', 81: 'Schauer', 82: 'heftige Schauer', 85: 'Schneeschauer', 86: 'starke Schneeschauer', 95: 'Gewitter', 96: 'Gewitter mit Hagel', 97: 'starkes Gewitter', 99: 'Gewitter mit Hagel' };
    const schnee = (c) => (c >= 71 && c <= 77) || c === 85 || c === 86;
    const uhr = (min) => String(Math.floor(min / 60) % 24).padStart(2, '0') + ':' + String(Math.round(min) % 60).padStart(2, '0');
    // Das Wetter in Worten – für die Karte „Bedingungen“ und die Zeile unter dem Titel
    function wetterWort(wx) {
      if (!wx || wx.t == null) return null;
      const t = Math.round(wx.t), tf = wx.tf == null ? null : Math.round(wx.tf), w = wx.w == null ? null : Math.round(wx.w), himmel = wx.c != null && CODE_WORT[wx.c] ? CODE_WORT[wx.c] : wx.cl == null ? null : wx.cl < 20 ? 'klar' : wx.cl < 60 ? 'teils bewölkt' : 'bedeckt';
      const nass = wx.r >= 0.1 ? dz(wx.r) + ' mm ' + (schnee(wx.c) ? 'Schnee' : 'Niederschlag') : 'trocken';
      const wind = w == null ? null : w < 6 ? 'kaum Wind' : windWort(w) + (wx.wr != null ? ' aus ' + richtung(wx.wr) : '') + ', ' + w + ' km/h';
      return { temp: t + ' °C', gefuehlt: tf != null && Math.abs(tf - t) >= 2 ? 'gefühlt ' + tf + ' °C' : null, himmel, nass, wind, boeen: wx.wb != null && w != null && wx.wb >= 25 && wx.wb >= w + 10 ? 'Böen bis ' + wx.wb + ' km/h' : null,
        verlauf: wx.ta != null && wx.te != null && Math.abs(wx.te - wx.ta) >= 2 ? 'von ' + Math.round(wx.ta) + ' auf ' + Math.round(wx.te) + ' °C' : null,
        kurz: [t + ' °C', w != null && w >= 6 ? 'Wind ' + w + ' km/h' + (wx.wr != null ? ' ' + RICHTUNG_KURZ[sektor(wx.wr)] : '') : null, wx.r >= 0.1 ? (schnee(wx.c) ? 'Schnee' : 'nass') : null].filter(Boolean).join(' · ') };
    }
    const saettigung = (t) => 610.94 * Math.exp((17.625 * t) / (t + 243.04)); // Sättigungsdampfdruck in Pa (Magnus-Formel)
    function luftdichte(t, p, rh) { // °C, hPa am Boden, % → kg/m³ (feuchte Luft ist etwas leichter als trockene)
      if (zahl(t) == null) return null;
      const P = (zahl(p) == null ? 1013.25 : +p) * 100, pv = (clamp(zahl(rh) == null ? 50 : +rh, 0, 100) / 100) * saettigung(+t), T = +t + 273.15;
      return (P - pv) / (287.058 * T) + pv / (461.495 * T);
    }
    // Feuchtkugeltemperatur aus Lufttemperatur und relativer Feuchte (Stull 2011; gültig von −20 bis 50 °C und 5 bis 99 %)
    const feuchtkugel = (t, rh) => t * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) + Math.atan(t + rh) - Math.atan(rh - 1.676331) + 0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) - 4.686035;
    const wbgtSchatten = (t, rh) => 0.7 * feuchtkugel(clamp(t, -20, 50), clamp(rh, 5, 99)) + 0.3 * t; // WBGT ohne Sonnenlast: 0,7 × Feuchtkugel + 0,3 × Luft
    // Laufen: Abstand zum Bereich, in dem am schnellsten gelaufen wird (7,5–15 °C WBGT) → erwarteter Tempoverlust in Prozent
    function hitzeLauf(wx) {
      if (!wx || wx.t == null || wx.rh == null) return null; const g = wbgtSchatten(wx.t, wx.rh);
      return { wbgt: r1(g), pct: r1(g > 15 ? 0.4 * (g - 15) : g < 7.5 ? 0.3 * (7.5 - g) : 0), lage: g > 15 ? 'warm' : g < 7.5 ? 'kalt' : 'optimal' };
    }
    const KOERPER = 0.5; // so viel vom Wind in 10 m Höhe kommt auf Körperhöhe an (offenes Gelände rund 0,6, bebaut oder bewaldet weniger)
    function windBei(wx, min) { // Wind zur Minute min nach dem Start → { s (km/h), d (Grad, woher er kommt) }
      const S = (wx.st || []).filter((z) => z[2] != null && z[3] != null);
      if (!S.length) return wx.w != null && wx.wr != null ? { s: wx.w, d: wx.wr } : null;
      if (min <= S[0][0]) return { s: S[0][2], d: S[0][3] }; if (min >= S[S.length - 1][0]) return { s: S[S.length - 1][2], d: S[S.length - 1][3] };
      let i = 0; while (i < S.length - 2 && S[i + 1][0] <= min) i++;
      const a = S[i], b = S[i + 1], f = clamp((min - a[0]) / Math.max(1, b[0] - a[0]), 0, 1), x = (1 - f) * a[2] * Math.sin(rad(a[3])) + f * b[2] * Math.sin(rad(b[3])), y = (1 - f) * a[2] * Math.cos(rad(a[3])) + f * b[2] * Math.cos(rad(b[3]));
      return { s: a[2] + f * (b[2] - a[2]), d: x || y ? ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360 : a[3] };
    }
    /* Wind auf deiner Strecke. kurs: { q: [[8 Sektoren] × 4 Viertel der Zeit], d: [Strecke je Viertel] } – aus der Auswertung der Einheit.
       → Anteile der Strecke mit Wind von vorn (± 60°), von hinten und von der Seite, mittlere Gegenwind-Komponente (km/h, in 10 m Höhe) */
    function windAuf(kurs, wx, dauerMin) {
      if (!kurs || !Array.isArray(kurs.q) || kurs.q.length !== 4 || !wx || !(dauerMin > 0)) return null;
      const D = Array.isArray(kurs.d) && kurs.d.length === 4 ? kurs.d.map((x) => Math.max(0, +x || 0)) : [1, 1, 1, 1], ges = D.reduce((s, x) => s + x, 0); if (!(ges > 0)) return null;
      let gegen = 0, rueck = 0, seite = 0, komp = 0; const vq = [], sektoren = new Array(8).fill(0), zellen = [];
      for (let q = 0; q < 4; q++) {
        const W = windBei(wx, ((q + 0.5) / 4) * dauerMin), Q = kurs.q[q]; if (!W || !Array.isArray(Q) || Q.length !== 8) return null;
        const sum = Q.reduce((s, x) => s + (+x || 0), 0); let kq = 0; if (!(sum > 0)) { vq.push(0); continue; }
        for (let s = 0; s < 8; s++) {
          const anteil = ((+Q[s] || 0) / sum) * (D[q] / ges), c = Math.cos(rad(W.d - s * 45)), h = W.s * c; if (!anteil) continue;
          if (c >= 0.5) gegen += anteil; else if (c <= -0.5) rueck += anteil; else seite += anteil;
          komp += anteil * h; kq += ((+Q[s] || 0) / sum) * h; sektoren[s] += anteil; zellen.push({ anteil, h });
        }
        vq.push(r1(kq));
      }
      const halb = (a, b) => (D[a] + D[b] > 0 ? (vq[a] * D[a] + vq[b] * D[b]) / (D[a] + D[b]) : 0);
      return { gegen, rueck, seite, komp, vq, h1: halb(0, 1), h2: halb(2, 3), sektoren, zellen };
    }
    const radPhysik = (a) => { a = a || {}; return { cda: +a.cda_m2 || 0.3, crr: +a.crr || 0.004, m: (+a.gewicht_ref_kg || 75) + (+a.rad_kg || 10), rho: +a.luftdichte || 1.2, eta: +a.antrieb_eta || 0.976 }; }; // wie die Zielzeiten
    function radTempoWind(p, ph, wind) { // m/s in der Ebene bei Leistung p und Gegenwind wind (m/s auf Lenkerhöhe, negativ = Rückenwind)
      const F = ph.crr * ph.m * 9.81, k = 0.5 * ph.rho * ph.cda, P = ph.eta * p; let lo = 0.3, hi = 40;
      for (let i = 0; i < 50; i++) { const v = (lo + hi) / 2, va = v + wind; if (k * va * Math.abs(va) * v + F * v > P) hi = v; else lo = v; }
      return (lo + hi) / 2;
    }
    // Rad: Zeit mit und ohne Wind bei gleicher Leistung · o: { p, a, zellen (aus windAuf), km, rho }
    function radWind(o) {
      if (!o || !(o.p > 30) || !o.zellen || !o.zellen.length) return null;
      const ph = Object.assign(radPhysik(o.a), o.rho ? { rho: o.rho } : {}), v0 = radTempoWind(o.p, ph, 0); let t = 0, w = 0;
      o.zellen.forEach((z) => { t += z.anteil / radTempoWind(o.p, ph, (z.h / 3.6) * KOERPER); w += z.anteil; }); if (!(w > 0)) return null;
      const vw = w / t;
      return { kmh0: v0 * 3.6, kmh: vw * 3.6, sek: o.km > 0 ? o.km * 1000 * (1 / vw - 1 / v0) : null, cda: ph.cda };
    }
    // Rad: Tempo bei der Luftdichte des Tages gegen die deiner Rennrechnung · o: { p, a, rho, km }
    function radLuft(o) {
      if (!o || !(o.p > 30) || !(o.rho > 0.8)) return null;
      const ph = radPhysik(o.a), v = radTempoWind(o.p, Object.assign({}, ph, { rho: o.rho }), 0), vr = radTempoWind(o.p, ph, 0), km = o.km > 0 ? o.km : 100;
      return { kmh: v * 3.6, kmhRef: vr * 3.6, diff: (v - vr) * 3.6, rhoRef: ph.rho, km, min: ((km * 1000) / v - (km * 1000) / vr) / 60 };
    }
    const PUGH = 2.0 / (18.5 * 18.5); // Liter Sauerstoff pro Minute je (m/s)² Anströmung: von 3,0 auf 5,0 l/min bei 18,5 m/s (Pugh 1971)
    // Laufen: Mehrbedarf durch Wind über die Strecke in Prozent · o: { v (m/s), kg, zellen }
    function laufWind(o) {
      if (!o || !(o.v > 1.5) || !o.zellen || !o.zellen.length) return null;
      const v = o.v, vo2 = ((3.5 + 0.2 * v * 60) * (o.kg > 30 ? o.kg : 70)) / 1000; let netto = 0, gegen = 0, gw = 0; // Bedarf beim Laufen nach ACSM, in Litern pro Minute
      o.zellen.forEach((z) => { const va = v + (z.h / 3.6) * KOERPER, d = (PUGH * (va * Math.abs(va) - v * v)) / vo2; netto += z.anteil * d; if (z.h > 0) { gegen += z.anteil * d; gw += z.anteil; } });
      return { netto: 100 * netto, gegen: gw > 0 ? (100 * gegen) / gw : 0 };
    }
    const windSatz = (wx) => { const w = Math.round(wx.w); return windWort(w).replace(/^./, (c) => c.toUpperCase()) + (wx.wr != null ? ' aus ' + richtung(wx.wr) : '') + ' (' + w + ' km/h in 10 m Höhe' + (wx.wb >= 25 && wx.wb >= w + 10 ? ', Böen bis ' + wx.wb : '') + ').'; };
    const haelftenSatz = (W) => (W.h1 <= -3 && W.h2 >= 3 ? ' Erste Hälfte mit Rückenwind, zweite gegen den Wind.' : W.h1 >= 3 && W.h2 <= -3 ? ' Erste Hälfte gegen den Wind, zweite mit Rückenwind.' : '');
    /* Was das Wetter mit der Einheit gemacht hat → [{ id, ton, titel, text, quelle, beleg }].
       o: { sport: 'run' | 'bike' | 'swim' | …, wx, wind (aus windAuf), a (Athletenwerte), v (m/s im Schnitt), p (Watt im Schnitt), km, bezugKm (Raddistanz des Ziels) } */
    function wetterWirkung(o) {
      const L = [], wx = o && o.wx; if (!wx || wx.t == null) return L;
      const add = (x) => L.push(Object.assign({ ton: 'neutral', quelle: '', beleg: '' }, x)), W = o.wind, a = o.a || {};
      if (o.sport === 'run') {
        const H = hitzeLauf(wx), pace = o.v > 1.5 ? 1000 / o.v : null, sek = H && pace ? Math.round((pace * H.pct) / 100) : null;
        const lage = H ? 'Geschätzte WBGT ' + dz(H.wbgt, 0) + ' °C im Schatten (' + Math.round(wx.t) + ' °C Luft, ' + Math.round(wx.rh) + ' % Feuchte)' : '';
        if (H && H.lage === 'warm' && H.pct >= 0.8) add({ id: 'hitze', ton: H.pct >= 2.4 ? 'achtung' : 'hinweis', titel: 'Wärme hat Tempo gekostet',
          text: lage + ' – ' + dz(H.wbgt - 15, 0) + ' Grad über dem Bereich, in dem am schnellsten gelaufen wird. In Wettkämpfen kostet jedes Grad rund 0,4 % Tempo: hier etwa ' + dz(H.pct) + ' %' + (sek ? ', also rund ' + sek + ' Sekunden pro Kilometer' : '') + '. Im Training zeigt sich das meist als höherer Puls bei gleichem Tempo.' + (wx.td >= 16 ? ' Taupunkt ' + Math.round(wx.td) + ' °C: Schweiß verdunstet schlecht.' : '') + (wx.sr >= 400 ? ' In der Sonne wirkt es noch wärmer – gerechnet ist der Schatten.' : ''),
          quelle: 'Mantzios et al., Med Sci Sports Exerc 2022 · Ely et al., Med Sci Sports Exerc 2007 (Hitze)', beleg: 'gut' });
        else if (H && H.lage === 'kalt' && H.pct >= 0.8) add({ id: 'kalt', ton: 'hinweis', titel: 'Kälte hat etwas Tempo gekostet', text: lage + ' – unter dem Bereich, in dem am schnellsten gelaufen wird (7,5 bis 15 °C). In Wettkämpfen kostet jedes Grad darunter rund 0,3 % Tempo: hier etwa ' + dz(H.pct) + ' %' + (sek ? ', also rund ' + sek + ' Sekunden pro Kilometer' : '') + '. Länger einlaufen hilft.', quelle: 'Mantzios et al., Med Sci Sports Exerc 2022', beleg: 'teils' });
        else if (H && H.lage === 'optimal') add({ id: 'ideal', ton: 'gut', titel: 'Temperatur wie gemacht fürs Laufen', text: lage + ' – genau der Bereich, in dem am schnellsten gelaufen wird (7,5 bis 15 °C). An der Temperatur lag es heute nicht.', quelle: 'Mantzios et al., Med Sci Sports Exerc 2022', beleg: 'gut' });
        if (W && wx.w >= 12) {
          const K = laufWind({ v: o.v, kg: +a.gewicht_ref_kg, zellen: W.zellen });
          add({ id: 'wind', ton: K && K.netto >= 2 ? 'hinweis' : 'neutral', titel: 'Wind: ' + pct(W.gegen) + ' % der Strecke von vorn',
            text: windSatz(wx) + haelftenSatz(W) + (K && K.netto >= 0.5 ? ' Gegenwind kostet mehr, als Rückenwind zurückgibt: über die ganze Strecke rund ' + dz(K.netto) + ' % mehr Aufwand' + (K.gegen >= K.netto + 1 ? ', in den Stücken gegen den Wind rund ' + dz(K.gegen) + ' %' : '') + '. Gerechnet mit der Hälfte des Windes auf Körperhöhe.' : ' Unterm Strich hat er kaum etwas gekostet.'),
            quelle: 'Pugh, J Physiol 1971 · Davies, J Appl Physiol 1980', beleg: 'teils' });
        }
      }
      if (o.sport === 'bike') {
        const rho = luftdichte(wx.t, wx.p, wx.rh), LD = o.p > 30 ? radLuft({ p: o.p, a, rho, km: o.bezugKm }) : null;
        if (W && wx.w >= 10) {
          const K = radWind({ p: o.p, a, zellen: W.zellen, km: o.km, rho });
          add({ id: 'wind', ton: K && K.sek >= 120 ? 'hinweis' : 'neutral', titel: 'Wind: ' + pct(W.gegen) + ' % von vorn, ' + pct(W.rueck) + ' % von hinten',
            text: windSatz(wx) + haelftenSatz(W) + (K && K.sek != null ? (Math.abs(K.sek) < 20 ? ' Bei gleicher Leistung hat er unterm Strich kaum Zeit gekostet.' : ' Bei gleicher Leistung hat er dich rund ' + (Math.abs(K.sek) >= 90 ? dz(Math.abs(K.sek) / 60, Math.abs(K.sek) >= 600 ? 0 : 1) + ' Minuten' : Math.round(Math.abs(K.sek) / 5) * 5 + ' Sekunden') + (K.sek > 0 ? ' gekostet – Gegenwind bremst stärker, als Rückenwind schiebt.' : ' geschenkt.')) + ' Gerechnet mit ' + dz(K.cda, 2) + ' m² CdA und der Hälfte des Windes auf Lenkerhöhe.' : ''),
            quelle: 'Martin et al., J Appl Biomech 1998 (Radmodell)', beleg: 'teils' });
          if (wx.wb >= 45) add({ id: 'boeen', ton: 'hinweis', titel: 'Böen bis ' + wx.wb + ' km/h', text: 'Mit hohen Felgen und in Aero-Position wird das Rad bei solchen Böen unruhig. Tempo und Gleichmäßigkeit von heute sind kein Maßstab.' });
        }
        if (LD && Math.abs(LD.diff) >= 0.3) add({ id: 'luft', ton: 'neutral', titel: LD.diff < 0 ? 'Dichte Luft bremst' : 'Dünne Luft hilft',
          text: 'Luftdichte ' + dz(rho, 3) + ' kg/m³ (' + Math.round(wx.t) + ' °C' + (wx.p ? ', ' + Math.round(wx.p) + ' hPa' : '') + '). Bei deinen ' + Math.round(o.p) + ' W sind das in der Ebene ' + dz(LD.kmh) + ' km/h – ' + dz(Math.abs(LD.diff)) + ' km/h ' + (LD.diff < 0 ? 'weniger' : 'mehr') + ' als bei der Luftdichte deiner Rennrechnung (' + dz(LD.rhoRef, 2) + '). Auf ' + Math.round(LD.km) + ' km macht das rund ' + Math.max(1, Math.round(Math.abs(LD.min))) + ' ' + (Math.round(Math.abs(LD.min)) === 1 ? 'Minute' : 'Minuten') + '. Vergleiche Tempo nur bei ähnlicher Temperatur – die Watt zählen.',
          quelle: 'Martin et al., J Appl Biomech 1998 (Radmodell)', beleg: 'gut' });
        if (wx.t >= 25) add({ id: 'hitze', ton: 'hinweis', titel: 'Warm: ' + Math.round(wx.t) + ' °C', text: 'Bei Hitze steigt der Puls bei gleicher Leistung, und die Leistung, die du lange halten kannst, sinkt. Puls und Watt von heute sagen deshalb weniger über deine Form.' + (wx.td >= 16 ? ' Taupunkt ' + Math.round(wx.td) + ' °C: Schweiß verdunstet schlecht.' : ''), quelle: 'Périard et al., Physiol Rev 2021', beleg: 'gut' });
      }
      if (o.sport === 'swim' && wx.w >= 20) add({ id: 'wind', ton: 'hinweis', titel: 'Wind: ' + Math.round(wx.w) + ' km/h', text: windSatz(wx) + ' Wellen machen Atmen und Orientieren schwerer. Das Tempo von heute ist kein Maßstab fürs Becken.' });
      if (wx.r >= 1 && (o.sport === 'run' || o.sport === 'bike')) add({ id: 'nass', titel: 'Nass: ' + dz(wx.r) + ' mm ' + (schnee(wx.c) ? 'Schnee' : 'Niederschlag'), text: o.sport === 'bike' ? 'Nasse Straße heißt längerer Bremsweg und weniger Grip in Kurven. Das Tempo von heute ist kein Maßstab.' : 'Nasse Kleidung kühlt – bei Wind und unter 10 °C deutlich. Der Untergrund kostet etwas Abdruck.' });
      if (wx.dunkel >= 10 && wx.auf != null && (o.sport === 'run' || o.sport === 'bike')) add({ id: 'dunkel', titel: wx.dunkel + ' Minuten im Dunkeln', text: 'Sonnenaufgang ' + uhr(wx.auf) + ', Sonnenuntergang ' + uhr(wx.unter) + ' Uhr. Im Dunkeln bist du meist etwas vorsichtiger unterwegs – und brauchst Licht und Reflektoren.' });
      return L;
    }

    /* ---------- Uhrzeit ---------- */
    const FENSTER = [[4, 'nachts', 'in der Nacht'], [7, 'frueh', 'früh am Morgen'], [10, 'morgen', 'am Morgen'], [12, 'vormittag', 'am Vormittag'], [14, 'mittag', 'am Mittag'], [17, 'nachmittag', 'am Nachmittag'], [20, 'abend', 'am frühen Abend'], [23, 'spaet', 'am Abend'], [25, 'nachts', 'in der Nacht']];
    /* o: { start: 'HH:MM', min, hist: [{ start, ef }] (dieselbe Sportart in den 12 Wochen davor; ef: Effizienz lockerer Einheiten), wach: 'HH:MM' (Aufwachen an dem Tag) }
       → { start, ende (Minuten des Tages), fenster, wort, gewohnt: { median, diff, text }, vergleich: { n1 (bis 11 Uhr), n2 (ab 15 Uhr), pct, klar }, wach (Minuten seit dem Aufwachen) } */
    function tageszeit(o) {
      const s = minVon(o && o.start); if (s == null) return null;
      const F = FENSTER.find(([h]) => s < h * 60), aus = { start: s, ende: (s + Math.round(o.min || 0)) % 1440, fenster: F[1], wort: F[2] };
      const H = (o.hist || []).map((h) => ({ s: minVon(h.start), ef: zahl(h.ef) })).filter((h) => h.s != null);
      if (H.length >= 6) {
        const nah = (x, y) => Math.abs(x - y) <= 75, anteil = H.filter((h) => nah(h.s, s)).length / H.length;
        let best = null; H.forEach((h) => { const G = H.filter((x) => nah(x.s, h.s)); if (!best || G.length > best.length) best = G; }); // das dichteste Fenster von ± 75 Minuten
        const m = median(best.map((h) => h.s)), d = s - m, ab = Math.abs(d);
        aus.gewohnt = { median: Math.round(m), diff: Math.round(d), n: H.length, anteil: Math.round(100 * anteil), text: anteil >= 0.6 ? 'deine übliche Zeit' : anteil >= 0.25 ? 'eine deiner üblichen Zeiten' : (ab >= 105 ? Math.round(ab / 60) + ' Stunden ' : 'gut eine Stunde ') + (d < 0 ? 'früher' : 'später') + ' als meist – am häufigsten startest du gegen ' + uhrzeit(Math.round(m / 15) * 15) + ' Uhr' };
        const frueh = H.filter((h) => h.s < 660 && h.ef != null).map((h) => h.ef), spaet = H.filter((h) => h.s >= 900 && h.ef != null).map((h) => h.ef);
        if (frueh.length >= 5 && spaet.length >= 5) { const V = vergleich(spaet, frueh); if (V && V.m2 > 0) { const rel = (100 * V.diff) / V.m2; aus.vergleich = { n1: frueh.length, n2: spaet.length, pct: r1(rel), klar: !!V.klar && Math.abs(rel) >= 1.5 }; } }
      }
      const w = minVon(o.wach); if (w != null && s >= w && s - w <= 300) aus.wach = s - w;
      return aus;
    }

    /* ---------- Links und rechts ---------- */
    const GCT_Q = 'Garmin, Handbuch: Balance der Bodenkontaktzeit';
    // Laufen: Anteil der Bodenkontaktzeit links in Prozent. Garmins Stufen: bis 50,7 gut (40 % der Läufer), bis 52,2 mäßig (50 %), darüber deutlich (10 %)
    function balanceLauf(links) {
      const l = zahl(links); if (l == null || l < 40 || l > 60) return null;
      const ab = Math.round(Math.abs(l - 50) * 10) / 10, seite = l >= 50 ? 'links' : 'rechts', fuss = l >= 50 ? 'linker' : 'rechter', gross = dz(Math.max(l, 100 - l)), stufe = ab <= 0.7 ? 'gut' : ab <= 2.2 ? 'maessig' : 'deutlich';
      const T = { gut: ['Ausgeglichen', gross + ' % ' + seite + ' – beide Füße sind praktisch gleich lang am Boden. So laufen rund vier von zehn Läufern in Garmins Daten.'],
        maessig: ['Leicht einseitig', gross + ' % ' + seite + ': Dein ' + fuss + ' Fuß bleibt etwas länger am Boden. Das ist verbreitet – etwa jeder zweite Läufer liegt in diesem Bereich.'],
        deutlich: ['Deutlich einseitig', gross + ' % ' + seite + ': Dein ' + fuss + ' Fuß bleibt deutlich länger am Boden. So weit von der Mitte liegt nur etwa jeder zehnte Läufer. Bergauf, bergab und müde wird der Abstand oft größer. Bleibt er auch flach und frisch so und kommen Beschwerden dazu: ärztlich oder physiotherapeutisch abklären.'] }[stufe];
      return { links: r1(l), rechts: r1(100 - l), seite, stufe, farbe: { gut: 'green', maessig: 'yellow', deutlich: 'orange' }[stufe], titel: T[0], text: T[1], quelle: GCT_Q };
    }
    // Rad: Anteil der Leistung links in Prozent. Unterschiede von 5 bis 20 % zwischen den Beinen sind bei gesunden Radfahrern üblich (Carpes et al. 2010)
    function balanceRad(links) {
      const l = zahl(links); if (l == null || l < 30 || l > 70) return null;
      const ab = Math.round(Math.abs(l - 50) * 10) / 10, seite = l >= 50 ? 'links' : 'rechts', paar = Math.round(l) + ' / ' + (100 - Math.round(l)), stufe = ab <= 2 ? 'gut' : ab <= 5 ? 'maessig' : 'deutlich';
      const T = { gut: ['Ausgeglichen', paar + ' – höchstens 2 Punkte neben der Mitte.'],
        maessig: ['Leicht einseitig', paar + ': ' + seite + ' etwas stärker. Unterschiede dieser Größe sind bei gesunden Radfahrern üblich.'],
        deutlich: ['Deutlich einseitig', paar + ': ' + seite + ' klar stärker. Prüfe Sitzposition und Schuhplatten. Kommen Beschwerden dazu: ärztlich oder physiotherapeutisch abklären.'] }[stufe];
      return { links: r1(l), rechts: r1(100 - l), seite, stufe, farbe: { gut: 'green', maessig: 'yellow', deutlich: 'orange' }[stufe], titel: T[0], text: T[1], quelle: 'Carpes et al., Phys Ther Sport 2010' };
    }
    // Wie sich die Balance in der Einheit verschiebt · b: { l, a (erstes Drittel), e (letztes Drittel), lo (locker), hi (hart) } → Sätze
    function balanceVerlauf(b, rad_) {
      const S = []; if (!b) return S; const g = rad_ ? 1.5 : 0.6, wohin = (d) => (d > 0 ? 'nach links' : 'nach rechts');
      if (b.a != null && b.e != null && Math.abs(b.e - b.a) >= g) S.push('Vom ersten zum letzten Drittel wandert sie ' + wohin(b.e - b.a) + ' (' + dz(b.a) + ' → ' + dz(b.e) + ' % links) – so zeigt sich Ermüdung einer Seite.');
      else if (b.a != null && b.e != null) S.push('Vom ersten zum letzten Drittel bleibt sie stabil (' + dz(b.a) + ' → ' + dz(b.e) + ' % links).');
      if (b.lo != null && b.hi != null && Math.abs(b.hi - b.lo) >= g) S.push((rad_ ? 'Bei hoher Leistung ' : 'Im schnellen Tempo ') + (Math.abs(b.hi - 50) < Math.abs(b.lo - 50) ? (rad_ ? 'trittst' : 'läufst') + ' du gleichmäßiger' : 'wird der Unterschied größer') + ' (' + dz(b.lo) + ' → ' + dz(b.hi) + ' % links).');
      return S;
    }

    /* ---------- Gleiche Strecke ---------- */
    // gleiche Gegend am Start (rund ± 1 km), gleiche Länge (± 3 %), ähnliche Höhenmeter → frühere Einheiten auf derselben Strecke
    function gleicheStrecke(e, L) {
      const lat = zahl(e && e.lat), lon = zahl(e && e.lon), d = zahl(e && e.dist_m); if (lat == null || lon == null || !(d > 800)) return [];
      const hm = +e.elev_m || 0;
      return (L || []).filter((x) => x && String(x.id) !== String(e.id) && zahl(x.lat) != null && zahl(x.lon) != null && Math.abs(x.lat - lat) <= 0.0101 && Math.abs(x.lon - lon) <= 0.0151 && +x.dist_m > 0 && Math.abs(+x.dist_m / d - 1) <= 0.03 && Math.abs((+x.elev_m || 0) - hm) <= Math.max(15, 0.25 * hm));
    }

    /* ---------- Schwimmen ---------- */
    const becken = (G) => { const x = zahl(G && G.pool_m); return x == null || x <= 0 ? null : x > 200 ? x / 100 : x; }; // Garmin liefert die Beckenlänge in Zentimetern
    const ZIEL_SCHWIMM = { tri_ld: 3.8, tri_md: 1.9, tri_od: 1.5, tri_sprint: 0.75 };
    /* o: { G (Einheit von Garmin), a (Athletenwerte: css_s_100m), hist: [frühere Schwimmeinheiten], zielKm (Schwimmstrecke deines Ziels) }
       → { werte: { p100, pool, zug_m, pause_pct, im_wasser_min, … }, erkenntnisse: [{ id, prio, ton, titel, text, tipp, quelle, beleg }] } */
    function schwimmen(o) {
      const G = (o && o.G) || {}, a = (o && o.a) || {}, L = [], add = (x) => L.push(Object.assign({ ton: 'neutral', prio: 5, tipp: '', quelle: '', beleg: '' }, x));
      const d = zahl(G.dist_m), sek = zahl(G.moving_s) || zahl(G.dur_s), dur = zahl(G.dur_s), pool = becken(G); if (!(d > 0) || !(sek > 0)) return { werte: {}, erkenntnisse: L };
      const p100 = sek / (d / 100), css = zahl(a.css_s_100m), W = { p100: r1(p100), pool, m: Math.round(d) };
      if (pool && zahl(G.zuege_laenge) > 0) W.zug_m = r1(pool / G.zuege_laenge, 2);
      if (dur > sek + 60) { W.pause_pct = Math.round(100 * (1 - sek / dur)); W.im_wasser_min = Math.round(sek / 60); W.gesamt_min = Math.round(dur / 60); }
      const H = (o.hist || []).filter((x) => x && +x.dist_m >= 400 && (pool ? Math.abs((becken(x) || 0) - pool) < 1 : !becken(x))).slice(-8), mittel_ = (k) => { const v = H.map((x) => zahl(x[k])).filter((x) => x > 0); return v.length >= 3 ? median(v) : null; };
      if (css > 40) {
        const rel = p100 / css, dd = Math.round(Math.abs(p100 - css)), cs = ms2(css) + ' /100 m';
        if (rel <= 0.98) add({ id: 'tempo', prio: 1, ton: 'gut', titel: 'Schneller als deine CSS', text: 'Im Schnitt ' + ms2(p100) + ' /100 m – ' + dd + ' Sekunden schneller als deine CSS (' + cs + '). Über diese Strecke ist das eine harte Einheit.' });
        else if (rel <= 1.04) add({ id: 'tempo', prio: 1, ton: 'gut', titel: 'An deiner CSS', text: 'Im Schnitt ' + ms2(p100) + ' /100 m – ' + (dd <= 1 ? 'genau deine CSS' : dd + ' Sekunden neben deiner CSS') + ' (' + cs + '). Das ist Schwellentempo im Wasser.' });
        else if (rel <= 1.12) add({ id: 'tempo', prio: 2, titel: 'Im Ausdauertempo', text: 'Im Schnitt ' + ms2(p100) + ' /100 m – ' + dd + ' Sekunden langsamer als deine CSS (' + cs + '). Der Bereich für lange, gleichmäßige Sätze.' });
        else add({ id: 'tempo', prio: 3, titel: 'Locker oder Technik', text: 'Im Schnitt ' + ms2(p100) + ' /100 m – ' + dd + ' Sekunden langsamer als deine CSS (' + cs + '). Für Technik und Erholung richtig, für die Ausdauer zu ruhig.' });
      }
      const sw = zahl(G.swolf), swM = mittel_('swolf');
      if (sw > 0 && swM != null) {
        const dd = sw - swM;
        if (dd <= -2) add({ id: 'swolf', prio: 2, ton: 'gut', titel: 'Effizienter als zuletzt', text: 'SWOLF ' + Math.round(sw) + ' statt ' + Math.round(swM) + ' im Schnitt deiner letzten ' + H.length + ' Einheiten. Weniger Zeit und Züge pro Bahn zusammen – du kommst mit jedem Zug weiter.' });
        else if (dd >= 2) add({ id: 'swolf', prio: 2, ton: 'hinweis', titel: 'Weniger effizient als zuletzt', text: 'SWOLF ' + Math.round(sw) + ' statt ' + Math.round(swM) + ' im Schnitt deiner letzten ' + H.length + ' Einheiten. Mehr Züge oder mehr Zeit pro Bahn – oft ein Zeichen von Müdigkeit oder kürzeren Zügen.', tipp: 'Bleib bei langen Zügen, auch wenn es hart wird: lieber zwei Sekunden langsamer als zwei Züge mehr.' });
      }
      const zg = zahl(G.zuege_laenge), zgM = mittel_('zuege_laenge');
      if (zg > 0 && zgM != null && Math.abs(zg - zgM) >= 1) add({ id: 'zuege', prio: 3, ton: zg < zgM ? 'gut' : 'hinweis', titel: dz(zg) + ' Züge pro Bahn – ' + (zg < zgM ? 'weniger' : 'mehr') + ' als sonst', text: 'Dein Schnitt liegt bei ' + dz(zgM) + ' Zügen' + (W.zug_m ? '. Heute ' + dz(W.zug_m, 2) + ' m pro Zug' : '') + '. Die Uhr zählt nur den Arm, an dem sie sitzt.', tipp: zg > zgM ? 'Zähl auf lockeren Bahnen die Züge mit. Ziel: dein Schnitt, nicht mehr.' : '' });
      if (W.pause_pct != null && d >= 800) {
        if (W.pause_pct >= 35) add({ id: 'pause', prio: 3, ton: 'hinweis', titel: 'Viel Zeit am Beckenrand', text: W.im_wasser_min + ' von ' + W.gesamt_min + ' Minuten geschwommen – ' + W.pause_pct + ' % Pause.', tipp: 'Für die Ausdauer reichen 10 bis 20 Sekunden zwischen den Sätzen. Lange Pausen gehören zu Technik und Sprints.' });
        else if (W.pause_pct <= 15) add({ id: 'pause', prio: 4, ton: 'gut', titel: 'Kurze Pausen', text: W.im_wasser_min + ' von ' + W.gesamt_min + ' Minuten geschwommen – so wird aus der Einheit ein Ausdauerreiz.' });
      }
      const f4 = zahl(G.fs400), best4 = H.map((x) => zahl(x.fs400)).filter((x) => x > 0);
      if (f4 > 0 && d >= 800) { const p4 = f4 / 4, best = best4.length >= 3 ? Math.min(...best4) : null; if (best != null && f4 <= best) add({ id: 'schnell', prio: 2, ton: 'gut', titel: 'Schnellste 400 m seit ' + H.length + ' Einheiten', text: ms2(f4) + ' min – das sind ' + ms2(p4) + ' /100 m' + (css > 40 ? ', ' + Math.round(Math.abs(p4 - css)) + ' Sekunden ' + (p4 <= css ? 'schneller' : 'langsamer') + ' als deine CSS' : '') + '.' }); }
      if (!pool && zahl(G.temp_min) != null) { const t = Math.round((+G.temp_min + (zahl(G.temp_max) != null ? +G.temp_max : +G.temp_min)) / 2); add({ id: 'wasser', prio: 4, ton: t < 16 ? 'hinweis' : 'neutral', titel: 'Wasser rund ' + t + ' °C', text: 'Gemessen von der Uhr am Handgelenk.' + (t < 16 ? ' Unter 16 °C kühlst du schnell aus: nie allein schwimmen, langsam hineingehen, Neopren tragen.' : t >= 24 ? ' Warmes Wasser: Im Neopren wird es schnell zu heiß.' : '') }); }
      if (o.zielKm > 0 && d >= 1000) add({ id: 'strecke', prio: 6, titel: 'Auf ' + String(o.zielKm).replace('.', ',') + ' km gerechnet', text: 'In diesem Tempo wären ' + String(o.zielKm).replace('.', ',') + ' km in ' + stunden((p100 * o.zielKm * 10) / 60) + ' geschwommen' + (pool ? ' – im Becken, mit Abstoßen und ohne Wellen' : '') + '. Heute waren es ' + Math.round((100 * d) / (o.zielKm * 1000)) + ' % der Strecke.' });
      return { werte: W, erkenntnisse: L.sort((x, y) => x.prio - y.prio) };
    }

    /* ---------- Kraft ---------- */
    // Garmins Übungskategorien → Name und Körperregion (beine · oben · rumpf · ganz · sonst)
    const KRAFT_KAT = { SQUAT: ['Kniebeugen', 'beine'], LUNGE: ['Ausfallschritte', 'beine'], DEADLIFT: ['Kreuzheben', 'beine'], CALF_RAISE: ['Wadenheben', 'beine'], LEG_CURL: ['Beinbeuger', 'beine'], LEG_EXTENSION: ['Beinstrecker', 'beine'], LEG_PRESS: ['Beinpresse', 'beine'], HIP_RAISE: ['Hüftheben', 'beine'], HIP_STABILITY: ['Hüftstabilität', 'beine'], HIP_SWING: ['Kettlebell-Schwung', 'beine'], PLYO: ['Sprünge', 'beine'], STEP_UP: ['Aufsteiger', 'beine'],
      BENCH_PRESS: ['Bankdrücken', 'oben'], PUSH_UP: ['Liegestütze', 'oben'], PULL_UP: ['Klimmzüge', 'oben'], ROW: ['Rudern', 'oben'], SHOULDER_PRESS: ['Schulterdrücken', 'oben'], LATERAL_RAISE: ['Seitheben', 'oben'], FLYE: ['Fliegende', 'oben'], TRICEPS_EXTENSION: ['Trizepsdrücken', 'oben'], CURL: ['Bizeps-Curls', 'oben'], SHRUG: ['Schulterheben', 'oben'], SHOULDER_STABILITY: ['Schulterstabilität', 'oben'], LAT_PULLDOWN: ['Latzug', 'oben'], DIP: ['Dips', 'oben'],
      SIT_UP: ['Sit-ups', 'rumpf'], CRUNCH: ['Crunches', 'rumpf'], PLANK: ['Unterarmstütz', 'rumpf'], CORE: ['Rumpf', 'rumpf'], CHOP: ['Holzhacker', 'rumpf'], HYPEREXTENSION: ['Rückenstrecker', 'rumpf'], LEG_RAISE: ['Beinheben', 'rumpf'],
      OLYMPIC_LIFT: ['Gewichtheben', 'ganz'], TOTAL_BODY: ['Ganzkörper', 'ganz'], CARRY: ['Tragen', 'ganz'], SUSPENSION: ['Schlingentraining', 'ganz'], SANDBAG: ['Sandsack', 'ganz'], SLED: ['Schlitten', 'ganz'],
      CARDIO: ['Cardio', 'sonst'], WARM_UP: ['Aufwärmen', 'sonst'], BANDED_EXERCISES: ['Bandübungen', 'sonst'], BATTLE_ROPE: ['Seile', 'sonst'], UNKNOWN: ['Nicht erkannt', 'sonst'] };
    const REGION = { beine: 'Beine', oben: 'Oberkörper', rumpf: 'Rumpf', ganz: 'Ganzkörper', sonst: 'Sonstiges' };
    const kraftName = (kat) => (KRAFT_KAT[kat] ? KRAFT_KAT[kat] : [String(kat || '').toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) || 'Übung', 'sonst']);
    /* o: { G (Einheit: saetze [[Kategorie, Sätze, Wiederholungen, Höchstgewicht kg, Volumen kg, Sekunden]], saetze_n, wdh_n), min (im Gym), aktiv (Minuten in Sätzen),
            morgen: { titel, hart (true: harte Lauf- oder Radeinheit) } (was für morgen geplant ist), rpe }
       → { uebungen: [{ kat, name, region, saetze, wdh, kg, vol, s }], regionen: { beine, oben, rumpf, ganz, sonst } (Sätze), erkenntnisse } */
    function kraft(o) {
      const G = (o && o.G) || {}, L = [], add = (x) => L.push(Object.assign({ ton: 'neutral', prio: 5, tipp: '', quelle: '', beleg: '' }, x));
      const U = (Array.isArray(G.saetze) ? G.saetze : []).map((z) => { const [name, region] = kraftName(z[0]); return { kat: z[0], name, region, saetze: +z[1] || 0, wdh: +z[2] || 0, kg: +z[3] || 0, vol: +z[4] || 0, s: +z[5] || 0 }; }).filter((u) => u.saetze > 0 || u.wdh > 0);
      const R = { beine: 0, oben: 0, rumpf: 0, ganz: 0, sonst: 0 }; U.forEach((u) => { R[u.region] += u.saetze; });
      const echte = U.filter((u) => u.region !== 'sonst'), sN = zahl(G.saetze_n) || U.reduce((s, u) => s + u.saetze, 0), wN = zahl(G.wdh_n) || U.reduce((s, u) => s + u.wdh, 0), unbekannt = U.filter((u) => u.kat === 'UNKNOWN').reduce((s, u) => s + u.saetze, 0);
      if (sN > 0) add({ id: 'umfang', prio: 2, titel: sN + ' Sätze' + (wN > 0 ? ', ' + wN + ' Wiederholungen' : ''), text: (echte.length ? echte.length + (echte.length === 1 ? ' erkannte Übung' : ' erkannte Übungen') + ': ' + echte.slice().sort((x, y) => y.saetze - x.saetze).slice(0, 4).map((u) => u.name).join(', ') + '.' : 'Die Uhr hat die Übungen nicht erkannt.') + (o.aktiv > 0 && o.min > o.aktiv ? ' In Sätzen ' + Math.round(o.aktiv) + ' von ' + Math.round(o.min) + ' Minuten – der Rest ist Pause, und die gehört bei schwerem Training dazu.' : '') });
      const beine = R.beine + 0.5 * R.ganz;
      if (beine >= 6 && o.morgen && o.morgen.hart) add({ id: 'beine', prio: 1, ton: 'hinweis', titel: 'Schwere Beine vor ' + o.morgen.titel, text: Math.round(beine) + ' Sätze für die Beine – und morgen steht ' + o.morgen.titel + ' im Plan. Schweres Beintraining drückt Laufökonomie und Leistung bis zu zwei Tage.', tipp: 'Leg schwere Beine auf den Tag der harten Ausdauereinheit, danach – oder zwei Tage davor.', quelle: 'Doma et al., Sports Med 2017', beleg: 'gut' });
      else if (beine >= 6) add({ id: 'beine', prio: 3, titel: Math.round(beine) + ' Sätze für die Beine', text: 'Schweres Beintraining drückt Laufökonomie und Leistung bis zu zwei Tage. Plane die nächste harte Lauf- oder Radeinheit mit Abstand.', quelle: 'Doma et al., Sports Med 2017', beleg: 'gut' });
      if (sN >= 6 && unbekannt >= sN / 2) add({ id: 'erkannt', prio: 4, titel: 'Viele Übungen nicht erkannt', text: 'Die Uhr hat ' + unbekannt + ' von ' + sN + ' Sätzen keiner Übung zugeordnet. Mit dem Gym der App stehen Übungen, Gewichte und Wiederholungen genau da – und die Belastung rechnet genauer.' });
      if (U.length && !U.some((u) => u.kg > 0)) add({ id: 'gewicht', prio: 6, titel: 'Ohne Gewichte aufgezeichnet', text: 'Trägst du die Gewichte auf der Uhr oder im Gym der App ein, siehst du hier das bewegte Volumen – und ob es von Woche zu Woche wächst.' });
      return { uebungen: U, regionen: R, saetze: sN, wdh: wN, erkenntnisse: L.sort((x, y) => x.prio - y.prio) };
    }

    /* ---------- Fazit ---------- */
    const ersterSatz = (t) => { const m = /^(.*?[.!?])(\s|$)/.exec(String(t || '')); return m ? m[1] : String(t || ''); };
    const RENNEN = {
      run: { erholung: () => 'Bringt dem Rennen nichts Neues – macht aber die nächste harte Einheit möglich.',
        grundlage: (l) => (l ? 'Der größte Teil deines Rennens läuft in genau diesem Bereich. Jeder lockere Kilometer macht dein Renntempo etwas billiger.' : 'Grundlage trägt alles Schnelle: Je breiter sie ist, desto mehr harte Einheiten verträgst du.'),
        lang: (l) => (l ? 'Lange Läufe machen die Beine haltbar für den Lauf nach dem Rad. Es zählt, wie die letzten Kilometer aussehen – nicht, wie schnell die ersten waren.' : 'Lange Läufe machen dich haltbar: Sehnen, Speicher und Kopf gewöhnen sich an die Dauer.'),
        tempo: (l) => (l ? 'Zügig unter der Schwelle – nah an dem, was sich im Rennen hart anfühlen wird. Als gezielte Einheit gut, als Gewohnheit zu teuer.' : 'Zügig unter der Schwelle: das Tempo langer Rennen. Als gezielte Einheit gut, als Gewohnheit zu teuer.'),
        schwelle: () => 'Eine höhere Schwelle macht jedes Renntempo darunter leichter: Dasselbe Tempo kostet dann weniger.',
        vo2: (l) => (l ? 'Hebt die Decke. Für lange Rennen wirkt das indirekt: mehr Abstand zwischen Renntempo und Maximum.' : 'Hebt die Decke: mehr Sauerstoff für jedes Tempo darunter.'),
        anaerob: (l) => (l ? 'Für lange Rennen fast ohne Bedeutung – in kleinen Mengen gut für Laufstil und Tempogefühl.' : 'Kurze, harte Spitzen: für kurze Rennen wichtig, für lange die Würze.'),
        renntempo: () => 'Renntempo geübt: Körper und Kopf lernen genau das Tempo, das du am Renntag halten willst.',
        gemischt: () => 'Von allem etwas – zählt für die Ausdauer, setzt aber keinen gezielten Reiz für dein Rennen.' },
      bike: { erholung: () => 'Bringt dem Rennen nichts Neues – macht aber die nächste harte Einheit möglich.',
        grundlage: (l) => (l ? 'Grundlage auf dem Rad spart im Rennen Kohlenhydrate: Je mehr du bei Rennleistung aus Fett holst, desto mehr bleibt für den Lauf.' : 'Grundlage auf dem Rad: Je breiter sie ist, desto länger hältst du deine Leistung.'),
        lang: (l) => (l ? 'Stunden im Sattel, gleichmäßiger Druck, essen nach Plan – daraus besteht dein Radsplit.' : 'Lange Ausfahrten machen dich haltbar und üben das Essen auf dem Rad.'),
        tempo: (l) => (l ? 'Zügig, knapp über deinem Rennbereich: Das macht die Rennleistung relativ leichter – kostet aber deutlich mehr Erholung als Grundlage.' : 'Zügig unter der Schwelle: nah an der Leistung langer Rennen.'),
        schwelle: (l) => (l ? 'Eine höhere FTP hebt deinen ganzen Rennkorridor: Derselbe Anteil sind dann mehr Watt – mehr Tempo bei gleichem Aufwand.' : 'Eine höhere FTP macht jede Leistung darunter leichter.'),
        vo2: (l) => (l ? 'Hebt die Decke über deiner FTP. Für lange Rennen wirkt das indirekt – die FTP kann dann nachwachsen.' : 'Hebt die Decke über deiner FTP.'),
        anaerob: () => 'Für Zeitfahren und Triathlon kaum wichtig – nützlich für Antritte und kurze Wellen.',
        renntempo: (l) => (l ? 'Genau die Arbeit deines Radsplits: gleichmäßig im Korridor fahren und dabei essen.' : 'Renntempo geübt: gleichmäßig die Leistung fahren, die du am Renntag halten willst.'),
        gemischt: () => 'Von allem etwas – zählt für die Ausdauer, setzt aber keinen gezielten Reiz für dein Rennen.' },
      swim: (l) => (l ? 'Im Rennen zählt, wie frisch du aus dem Wasser kommst. Gleichmäßiges Tempo und lange Züge bringen mehr als Härte.' : 'Im Wasser zählt die Technik zuerst: lange Züge und ein gleichmäßiges Tempo.'),
      kraft: () => 'Kraft macht jeden Schritt und jeden Tritt etwas billiger und schützt Sehnen und Knochen – das zahlt sich in den letzten Stunden eines Rennens aus.',
      other: () => 'Zählt mit ihrer Belastung in deine Woche – einen direkten Bezug zum Rennen hat sie nicht.',
    };
    const HALT = { plan: 'Plan und Ausführung decken sich – so bleibt deine Woche berechenbar.', locker: 'Locker wirklich locker: genau dieses Gefühl merken.', kh: 'Essen nach der Uhr, nicht nach dem Hunger.', haelften: 'Das Anfangstempo – es hat bis zum Ende getragen.', drift: 'Das Anfangstempo – es hat bis zum Ende getragen.', km: 'Gleichmäßiges Tempo vom ersten Kilometer an.',
      vi: 'Ruhiger Druck auf dem Pedal, auch an Wellen.', ermuedung: 'Die Technik bis zum Schluss.', korridor: 'Die Disziplin im Rennkorridor.', stufen: 'Verhalten beginnen, zum Ende zulegen.', morgen: 'Belastung und Erholung passen zusammen.', swolf: 'Lange Züge, auch wenn es hart wird.', pause: 'Die kurzen Pausen zwischen den Sätzen.', tempo: 'Das Tempo zur CSS im Blick behalten.' };
    /* Das Fazit einer Einheit.
       c: { sport: 'run' | 'bike' | 'swim' | 'kraft' | 'other', min, reiz, leistung (true: Zonen nach Watt),
            plan: { titel, dauer: 'passt' | 'kuerzer' | 'laenger', reiz: 'passt' | 'haerter' | 'lockerer' | 'grau' | 'spitzen' | null, r } | null,
            C (Auswertung der Einheit), erk (Erkenntnisse), te (aus teDeutung), wirk (aus wetterWirkung),
            kh: null (bei kurzen Einheiten) | { lage: 'fehlt' | 'unter' | 'im' | 'über', g_h, lo, hi }, eff: { d, art } (Effizienz gegen ähnliche Einheiten, Prozent),
            morgen: { stufe: 0–2 } (der Morgen danach), frisch (true: von heute oder gestern), vor: { tune } (Tune am Morgen der Einheit), marken: [Bestmarken],
            bal (aus balanceLauf / balanceRad), ziel: { lang (true: lange Triathlon-Distanz), name }, tempi: [{ name, pace }], pace (s/km), a (Athletenwerte),
            koerper: { vor, danach } – Schmerz aus dem Check-in am Morgen der Einheit und am Morgen danach, je { n (von 10, ab 3), ort, lauf (true: Stelle, die beim Laufen zählt) } oder null }
       → { kopf: { ton, titel, text }, gut, schlecht, rennen, naechstes, behalten, fehlt, kontext } – jede Liste: [{ id, titel, text, tipp, von, bis }] */
    function fazit(c) {
      c = c || {}; const out = { gut: [], schlecht: [], rennen: [], naechstes: [], behalten: [], fehlt: [], kontext: [] }, C = c.C || null, a = c.a || {}, hat = (k, id) => out[k].some((x) => x.id === id);
      const add = (k, o) => { if (o && o.titel && !hat(k, o.id)) out[k].push(Object.assign({ prio: 5, text: '', tipp: '' }, o)); };
      const lang = !!(c.ziel && c.ziel.lang), P = c.plan;
      // Schmerz aus dem Check-in (ab 3 von 10) – am Bein oder ohne Angabe der Stelle streicht er Ratschläge, die mehr Last auf die Beine legen
      const KO = c.koerper || {}, wo = (x) => x.n + ' von 10' + (x.ort ? ', ' + x.ort : ''), wehBein = [KO.danach, KO.vor].some((x) => x && (x.lauf || !x.ort));
      // 1 · Plan gegen Ausführung
      let verfehlt = false;
      if (P) {
        const anteil = Math.round(100 * (P.r || 1)) + ' % der geplanten Dauer';
        if (P.reiz === 'passt' && P.dauer === 'passt') add('gut', { id: 'plan', prio: 1, titel: 'Plan getroffen', text: 'Dauer und Reiz wie geplant' + (P.titel ? ' (' + P.titel + ')' : '') + '.' });
        else if (P.reiz === 'passt') add('gut', { id: 'plan', prio: 1, titel: 'Geplanten Reiz getroffen', text: 'Der Reiz war da – bei ' + anteil + '.' });
        else if (P.reiz == null && P.dauer === 'passt') add('gut', { id: 'plan', prio: 3, titel: 'Dauer wie geplant', text: (P.titel ? P.titel + ': ' : '') + anteil + '.' });
        if (P.reiz === 'haerter' && !(C && C.ego)) add('schlecht', { id: 'plan_hart', prio: 1, titel: 'Härter als geplant', text: 'Geplant war eine lockere Einheit' + (P.titel ? ' (' + P.titel + ')' : '') + ' – gemessen war sie fordernder.', tipp: 'Lockere Tage locker lassen. Erst dann sitzen die harten.' });
        if (P.reiz === 'lockerer') {
          if (c.vor && c.vor.tune != null && c.vor.tune < 50) add('gut', { id: 'plan_raus', prio: 1, titel: 'Zu Recht herausgenommen', text: 'Der harte Teil fehlt – bei einem Tune von ' + c.vor.tune + ' % am Morgen war das die bessere Wahl.' });
          else { verfehlt = true; add('schlecht', { id: 'plan_locker', prio: 1, titel: 'Der harte Teil fehlt', text: 'Geplant war ein Reiz' + (P.titel ? ' (' + P.titel + ')' : '') + ' – angekommen ist eine lockere Einheit.', tipp: 'Fehlt die Frische: die harte Einheit um einen Tag schieben, statt sie halb zu machen.' }); }
        }
        if (P.reiz === 'grau') { verfehlt = true; add('schlecht', { id: 'plan_grau', prio: 1, titel: 'Zwischen den Zonen', text: 'Zu locker für den geplanten Reiz, zu hart für Grundlage.', tipp: 'Die harten Abschnitte kürzer und klar über der Schwelle – dazwischen wirklich locker.' }); }
        if (P.dauer === 'kuerzer' && P.reiz !== 'passt' && P.reiz !== 'haerter') add('schlecht', { id: 'plan_kurz', prio: 3, titel: 'Kürzer als geplant', text: anteil + '.' });
      }
      // 2 · Intensität: locker, Grauzone, Spitzen, Gleichmäßigkeit, Puls-Drift
      if (C) {
        const unter = c.leistung ? 'unter 76 % deiner FTP' : 'unter deiner ersten Schwelle';
        if (C.ego) add('schlecht', { id: 'ego', prio: 1, titel: 'Spitzen an einem lockeren Tag', text: ersterSatz(C.text) || 'Im Kern locker, aber mit harten Spitzen.', tipp: 'Antritte und Ampelsprints weglassen – oder als Steigerungen bewusst ans Ende legen.' });
        else if (C.typ === 'locker' && C.z1_pct != null && !hat('schlecht', 'plan_locker')) add('gut', { id: 'locker', prio: 2, titel: 'Locker geblieben', text: C.z1_pct + ' % der Zeit ' + unter + '.' });
        else if (C.typ === 'grauzone' && !hat('schlecht', 'plan_grau') && !(P && P.reiz === 'passt')) add('schlecht', { id: 'grau', prio: 1, titel: 'Viel Zeit in der Grauzone', text: C.z2_pct + ' % der Zeit ' + (c.leistung ? 'zwischen 76 und 100 % deiner FTP' : 'zwischen deinen Schwellen') + ' – zu hart für Grundlage, zu locker für einen gezielten Reiz.', tipp: 'Vor dem Start entscheiden: locker ' + unter + ' oder gezielt hart. Dazwischen kostet es Erholung, ohne mehr zu bringen.' });
        else if (C.typ === 'renntempo') add('gut', { id: 'korridor', prio: 1, titel: 'Im Rennkorridor gefahren', text: 'IF ' + dz(C.if, 2) + ' bei VI ' + dz(C.vi, 2) + ' – gleichmäßig im Bereich deines Rennens.' });
        const ruhig = !C.aufbau || C.aufbau === 'gleichmaessig';
        if (c.sport === 'bike' && C.vi != null && ruhig && c.min >= 45 && C.typ !== 'qualitaet') {
          if (C.vi <= 1.05 && C.typ !== 'renntempo') add('gut', { id: 'vi', prio: 3, titel: 'Gleichmäßig gefahren', text: 'VI ' + dz(C.vi, 2) + ' – kaum Spitzen, ruhiger Druck.' });
          else if (C.vi > 1.1) { // viel Rollen treibt die VI ebenso wie Spitzen – dann steht es dabei
            const roll = zahl(C.roll_pct) >= 10 ? Math.round(C.roll_pct) : 0;
            add('schlecht', { id: 'vi', prio: 2, titel: 'Unruhig gefahren', text: 'VI ' + dz(C.vi, 2) + ': Die Leistung schwankte stark' + (roll ? ' – auch, weil du ' + roll + ' % der Zeit ohne Druck gerollt bist.' : '. Jede Spitze kostet mehr, als sie an Tempo bringt.'), tipp: roll ? 'Bergab und im Flachen weitertreten, an Wellen sanft antreten – höchstens 10 % über deiner Zielleistung.' : 'An Wellen und nach Kurven sanft antreten: höchstens 10 % über deiner Zielleistung.' });
          }
        }
        const drift = C.decoupling_pct, warm = (c.wirk || []).some((w) => w.id === 'hitze');
        if (drift != null && !(c.erk || []).some((x) => x.id === 'haelften')) {
          if (drift < 5 && c.min >= 60) add('gut', { id: 'drift', prio: 2, titel: 'Puls blieb stabil', text: 'Puls-Drift ' + (drift <= 0 ? 'null' : dz(drift) + ' %') + ' über ' + stunden(c.min) + ' – deine Ausdauer trägt diese Dauer.' });
          else if (drift >= 8) add('schlecht', { id: 'drift', prio: 2, titel: 'Puls driftete deutlich', text: 'Puls-Drift ' + dz(drift) + ' %: In der zweiten Hälfte brauchtest du mehr Herzschläge für dieselbe Leistung.' + (warm ? ' Es war warm – das erklärt einen Teil.' : ''), tipp: warm ? 'Bei Wärme früher trinken und nach Puls statt nach Tempo dosieren.' : 'Lange lockere Einheiten und genug Kohlenhydrate drücken die Drift über Wochen.' });
        }
      }
      // 3 · Was der Verlauf zeigt (Intervalle, Einteilung, Technik, Steigung) – und beim Schwimmen und bei Kraft die Kennzahlen
      (c.erk || []).forEach((x) => {
        if (!x || !x.titel) return; const o = { id: x.id, prio: (x.prio || 5) + 1, titel: x.titel, text: ersterSatz(x.text), tipp: wehBein && /Krafttraining/.test(x.tipp || '') ? ersterSatz(x.tipp) : x.tipp || '', von: x.von, bis: x.bis }; /* mit Schmerz am Bein kein Rat zu schwerem Krafttraining */
        if (x.id === 'strecke') add('rennen', Object.assign(o, { text: x.text, prio: 2 }));
        else if (x.ton === 'gut') add('gut', o);
        else if (x.ton === 'achtung' || x.ton === 'hinweis') add('schlecht', o);
      });
      // 4 · Trainingseffekt gegen die Absicht
      const te = c.te;
      if (te && te.urteil) {
        if (te.aer && te.aer.wert >= 5) add('schlecht', { id: 'te', prio: 1, titel: te.urteil.titel, text: te.urteil.text, tipp: 'Die nächsten zwei Tage locker oder frei – und morgen früh auf Tune und Ruhepuls schauen.' });
        else if (te.urteil.ton === 'gut' && te.erwartet && te.erwartet.aus === 'plan') add('gut', { id: 'te', prio: 4, titel: te.urteil.titel, text: te.urteil.text });
        else if (te.urteil.ton === 'hinweis' && te.passt === 'drueber' && !hat('schlecht', 'plan_hart') && !hat('schlecht', 'ego')) { // Zonen und Uhr können auseinanderliegen – dann steht es dabei
          const lo = hat('gut', 'locker');
          add('schlecht', { id: 'te', prio: 3, titel: te.urteil.titel, text: te.urteil.text + (lo ? ' Nach deinen Zonen war sie locker – die Uhr sieht mehr.' : ''), tipp: lo ? 'Sieht die Uhr bei lockeren Einheiten öfter mehr als deine Zonen: Schwellen prüfen – und auf Schlaf, Wärme und Müdigkeit achten.' : 'Liegt der Wert bei lockeren Einheiten öfter über 3: Tempo herausnehmen oder kürzen.' });
        }
        else if (te.urteil.ton === 'hinweis' && te.passt === 'drunter' && !verfehlt && !hat('gut', 'plan_raus')) add('schlecht', { id: 'te', prio: 3, titel: te.urteil.titel, text: te.urteil.text });
      }
      // 5 · Verpflegung langer Einheiten
      if (c.kh) {
        const K = c.kh, rahmen = K.lo + ' bis ' + K.hi + ' g pro Stunde';
        if (K.lage === 'fehlt' || K.g_h == null) add('fehlt', { id: 'kh', prio: 1, titel: 'Kohlenhydrate eintragen', text: 'Ohne die Gramm pro Stunde bleibt die wichtigste Frage einer langen Einheit offen. Dein Ziel: ' + rahmen + '.' });
        else if (K.lage === 'unter') add('schlecht', { id: 'kh', prio: 1, titel: 'Zu wenig Kohlenhydrate', text: K.g_h + ' g pro Stunde – dein Ziel sind ' + rahmen + '.', tipp: 'Alle 20 Minuten essen oder trinken – Wecker auf der Uhr stellen und vorher ausrechnen, was in die Flaschen muss.' });
        else add('gut', { id: 'kh', prio: 1, titel: 'Verpflegung im Ziel', text: K.g_h + ' g Kohlenhydrate pro Stunde – dein Ziel sind ' + rahmen + '.' });
      }
      // 6 · Effizienz gegen ähnliche Einheiten
      if (c.eff && c.eff.d != null) {
        const E = c.eff, was = E.art === 'run' ? 'Meter pro Herzschlag' : E.art === 'bike' ? 'Watt pro Herzschlag' : null, bed = (c.wirk || []).filter((w) => w.id === 'nass' || (['hitze', 'wind', 'kalt'].includes(w.id) && (w.ton === 'hinweis' || w.ton === 'achtung'))).length; // nur, was wirklich etwas gekostet hat
        if (was && E.d >= 1.5) add('gut', { id: 'eff', prio: 3, titel: 'Effizienter als in ähnlichen Einheiten', text: '+' + dz(E.d, 0) + ' % ' + was + ' – mehr ' + (E.art === 'run' ? 'Tempo' : 'Leistung') + ' für denselben Puls.' });
        else if (was && E.d <= -1.5) add('schlecht', { id: 'eff', prio: 4, titel: 'Weniger effizient als in ähnlichen Einheiten', text: '−' + dz(-E.d, 0) + ' % ' + was + '.' + (bed ? ' Die Bedingungen erklären einen Teil davon.' : ' Müdigkeit, wenig Schlaf oder ein Infekt im Anflug drücken diesen Wert.') });
      }
      // 7 · Der Morgen danach – mit Schmerz im Check-in heißt es nicht „gut verkraftet“: HRV und Ruhepuls sagen nichts über Sehnen und Knochen
      if (c.morgen) {
        if (c.morgen.stufe === 0) add('gut', { id: 'morgen', prio: 2, titel: KO.danach ? 'Kreislauf erholt' : 'Gut verkraftet', text: 'Am Morgen danach waren HRV und Ruhepuls unauffällig.' + (KO.danach ? ' Sie zeigen die Erholung von Kreislauf und Nervensystem – nicht die von Muskeln, Sehnen und Knochen.' : '') });
        else if (c.morgen.stufe === 2) add('schlecht', { id: 'morgen', prio: 2, titel: 'Deutliche Spuren am Morgen danach', text: 'HRV, Ruhepuls oder Tune zeigten die Belastung klar.', tipp: 'Zwischen zwei harten Tagen einen lockeren mehr einplanen.' });
      } else if (c.frisch) add('fehlt', { id: 'morgen', prio: 3, titel: 'Der Morgen danach', text: 'Morgen früh steht hier, wie du die Einheit verkraftet hast – mit HRV, Ruhepuls und Tune. Schmerzen aus dem Check-in zählen mit.' });
      // 7b · Schmerz aus dem Check-in (ab 3 von 10): am Morgen danach oder schon am Morgen der Einheit.
      // War die Einheit dabei die längste, härteste oder weiteste seit Wochen, ist das mit Schmerz am Morgen danach kein Lob – es steht als Zusammenhang beim Schmerz.
      const sprung = KO.danach ? (c.marken || []).filter((m) => /^(Längste|Härteste|Weiteste)/.test(m)) : [], klein = (m) => m.charAt(0).toLowerCase() + m.slice(1), stufen = sprung.length ? ' Den Umfang danach in kleineren Schritten steigern.' : '';
      const sprungText = (L) => { // „Längster Lauf seit 3 Monaten“ + „Härtester Lauf seit 3 Monaten“ → „längster und härtester Lauf seit 3 Monaten“
        const G = []; L.forEach((m) => { const x = /^(\S+) (\S+) (.+)$/.exec(m), rest = x ? x[2] + ' ' + x[3] : klein(m), g = x && G.find((q) => q.rest === rest); if (g) g.adj.push(klein(x[1])); else G.push({ adj: x ? [klein(x[1])] : [], rest }); });
        return G.map((g) => (g.adj.length > 1 ? g.adj.slice(0, -1).join(', ') + ' und ' + g.adj[g.adj.length - 1] + ' ' : g.adj.length ? g.adj[0] + ' ' : '') + g.rest).join(', ');
      };
      if (KO.danach) add('schlecht', { id: 'schmerz', prio: 0, titel: 'Schmerz am Morgen danach', text: 'Im Check-in notiert: ' + wo(KO.danach) + '.' + (KO.vor ? ' Am Morgen der Einheit waren es ' + KO.vor.n + ' von 10.' : '') + (sprung.length ? ' Die Belastung war ungewohnt hoch: ' + sprungText(sprung) + '.' : ''),
        tipp: KO.danach.n >= 5 ? 'Ab 5 von 10: Training pausieren und ärztlich abklären lassen.' /* ab 5 wie im Check-in: Pause */
          : c.sport === 'run' && (KO.danach.lauf || !KO.danach.ort) ? 'Schmerz nach dem Laufen ist ein Signal: die nächste Laufeinheit aufs Rad oder ins Wasser legen – nur, wenn es dort schmerzfrei bleibt. Bleibt er oder nimmt er zu: ärztlich abklären.' + stufen
          : KO.danach.lauf ? 'Die Stelle entlasten und vorerst nicht laufen. Bleibt der Schmerz oder nimmt er zu: ärztlich abklären.' + stufen /* Bein nach Rad oder Schwimmen: wie im Check-in kein Laufen */
          : 'Die Stelle entlasten. Bleibt der Schmerz oder nimmt er zu: ärztlich abklären.' + stufen });
      else if (KO.vor) add('schlecht', { id: 'schmerz', prio: 1, titel: 'Mit Schmerz gestartet', text: 'Im Check-in am Morgen notiert: ' + wo(KO.vor) + '.',
        tipp: KO.vor.n >= 5 ? 'Ab 5 von 10 nicht trainieren: pausieren und ärztlich abklären lassen.' : c.sport === 'run' && KO.vor.lauf ? 'Mit Schmerz am Bein nicht laufen: aufs Rad oder ins Wasser ausweichen – nur, wenn es dort schmerzfrei bleibt. Bleibt er: ärztlich abklären.' : 'Mit Schmerz kürzen oder ausweichen. Bleibt er: ärztlich abklären.' });
      // 8 · Bestmarken, Balance, Gefühl
      (c.marken || []).filter((m) => !sprung.includes(m)).slice(0, 2).forEach((m, i) => add('gut', { id: 'marke' + i, prio: 4, titel: m, text: '' }));
      if (c.bal && c.bal.stufe === 'deutlich') add('schlecht', { id: 'balance', prio: 5, titel: 'Links und rechts ungleich', text: ersterSatz(c.bal.text), tipp: c.sport === 'bike' ? 'Sitzposition und Schuhplatten prüfen lassen.' : 'Kraft und Beweglichkeit je Seite prüfen – bei Beschwerden ärztlich abklären.' });
      if (C && C.rpe == null && (c.sport === 'run' || c.sport === 'bike') && c.frisch) add('fehlt', { id: 'rpe', prio: 4, titel: 'Anstrengung bewerten', text: 'Bewertest du die Einheit nach dem Speichern auf der Uhr, vergleicht Dreiklang dein Gefühl mit der Messung.' });
      // 9 · Bedingungen als Zusammenhang
      (c.wirk || []).filter((w) => w.ton === 'hinweis' || w.ton === 'achtung').slice(0, 2).forEach((w) => out.kontext.push({ id: w.id, text: w.titel }));
      // 10 · Was die Einheit fürs Rennen bringt
      const R = RENNEN[c.sport];
      const satz = typeof R === 'function' ? R(lang) : R && R[c.reiz] ? R[c.reiz](lang) : R ? R.gemischt(lang) : RENNEN.other();
      add('rennen', { id: 'reiz', prio: 1, titel: c.ziel && c.ziel.name ? 'Für ' + c.ziel.name : 'Für dein nächstes Rennen', text: satz });
      if (c.sport === 'bike' && C && C.korr && C.korr.s >= 600 && +a.rad_if_min > 0) add('rennen', { id: 'korr', prio: 2, titel: stunden(C.korr.s / 60) + ' im Rennkorridor', text: 'So lange lag deine Leistung zwischen ' + pct(a.rad_if_min) + ' und ' + pct(a.rad_if_max) + ' % deiner FTP' + (C.korr.lang >= 300 ? ' – am Stück höchstens ' + stunden(C.korr.lang / 60) : '') + '.' + (C.korr.drueber >= 600 ? ' Darüber: ' + stunden(C.korr.drueber / 60) + '.' : '') });
      if (c.sport === 'run' && c.pace > 0 && Array.isArray(c.tempi) && c.tempi.length) {
        let nah = null; c.tempi.forEach((z) => { if (!(z.pace > 0)) return; const d = Math.abs(z.pace / c.pace - 1); if (!nah || d < nah.d) nah = { z, d }; });
        if (nah && nah.d <= 0.04) add('rennen', { id: 'zieltempo', prio: 2, titel: 'Im Zieltempo für ' + nah.z.name, text: 'Im Schnitt ' + ms2(c.pace) + ' /km – dein Zieltempo liegt bei ' + ms2(nah.z.pace) + ' /km.' });
        else if (nah && ['grundlage', 'lang', 'erholung'].includes(c.reiz) && c.pace > nah.z.pace) add('rennen', { id: 'zieltempo', prio: 3, titel: Math.round(c.pace - nah.z.pace) + ' Sekunden pro Kilometer langsamer als dein Zieltempo', text: 'Für ' + nah.z.name + ' peilst du ' + ms2(nah.z.pace) + ' /km an. Dass lockere Einheiten klar langsamer sind, ist richtig so.' });
      }
      // 11 · Nächstes Mal und Beibehalten
      const sort = (L) => L.sort((x, y) => x.prio - y.prio);
      ['gut', 'schlecht', 'rennen', 'fehlt'].forEach((k) => sort(out[k]));
      out.schlecht.forEach((x) => { if (x.tipp && !out.naechstes.some((n) => n.text === x.tipp)) out.naechstes.push({ id: x.id, prio: x.prio, titel: x.titel, text: x.tipp, von: x.von, bis: x.bis }); });
      const heiss = (c.wirk || []).find((w) => w.id === 'hitze' && w.ton === 'achtung');
      if (heiss && !out.naechstes.some((n) => n.id === 'drift')) out.naechstes.push({ id: 'hitze', prio: 4, titel: 'Bei Wärme', text: 'Früh oder spät starten, nach Puls statt nach Tempo dosieren und von Anfang an trinken.' });
      out.gut.forEach((x) => { const k = HALT[x.id] || (/^iv\d*$/.test(x.id) ? 'Die Einteilung der Intervalle – gleichmäßig vom ersten bis zum letzten.' : null); if (k && !out.behalten.some((b) => b.text === k)) out.behalten.push({ id: x.id, prio: x.prio, titel: x.titel, text: k }); });
      if (out.behalten.some((b) => b.id === 'haelften' || b.id === 'drift')) out.behalten = out.behalten.filter((b) => b.id !== 'km'); // die Einteilung nur einmal nennen
      if (hat('schlecht', 'schmerz') && KO.danach) out.behalten = out.behalten.filter((b) => b.id !== 'morgen'); // mit Schmerz am Morgen danach passt „Belastung und Erholung passen zusammen“ nicht
      // Kopf: ein Urteil in einer Zeile
      const ng = out.gut.length, ns = out.schlecht.length, schwer = out.schlecht.filter((x) => x.prio <= 1).length;
      const wehKopf = KO.danach || (KO.vor && KO.vor.n >= 5 ? KO.vor : null); // Schmerz am Morgen danach (oder ab 5 schon am Morgen der Einheit) steht über allem anderen
      out.kopf = wehKopf ? { ton: wehKopf.n >= 5 ? 'achtung' : 'hinweis', titel: 'Schmerz geht vor' } : verfehlt ? { ton: 'hinweis', titel: 'Reiz verfehlt' } : !ns && ng >= 2 ? { ton: 'gut', titel: 'Saubere Einheit' } : !ns ? { ton: 'gut', titel: 'Solide Einheit' } : schwer >= 2 || (ns >= 3 && ns > ng) ? { ton: 'achtung', titel: 'Mehrere Baustellen' } : ns === 1 ? { ton: 'neutral', titel: ng ? 'Gut – mit einem Punkt zum Bessermachen' : 'Ein Punkt zum Bessermachen' } : { ton: 'neutral', titel: ng >= ns ? 'Gut – mit Punkten zum Bessermachen' : 'Einiges zum Bessermachen' };
      out.kopf.text = [ng ? ng + ' × richtig gemacht' : null, ns ? ns + ' × nicht rund' : null, out.fehlt.length ? out.fehlt.length + ' × fehlt noch etwas' : null].filter(Boolean).join(' · ');
      return out;
    }

    /* ---------- VO2max: Pausen und Rückkehr ---------- */
    /* Trainingspausen: Wochen (Montag bis Sonntag) mit weniger als 60 Minuten Ausdauer, mindestens zwei in Folge.
       E: [{ date, min, sport }] → [{ von (Montag), bis (Sonntag), wochen, offen (true: hält noch an) }] – die laufende Woche zählt nicht mit */
    function pausen(E, heute, o) {
      const grenze = (o && o.min) || 60, A = (E || []).filter((e) => e && e.date && ['run', 'bike', 'swim'].includes(e.sport) && +e.min > 0); if (!A.length || !heute) return [];
      const W = {}; A.forEach((e) => { const m = montag(e.date); W[m] = (W[m] || 0) + +e.min; });
      const L = [], ende = montag(heute); let start = null, n = 0;
      for (let m = Object.keys(W).sort()[0]; m < ende; m = plus(m, 7)) { if ((W[m] || 0) < grenze) { if (!n) start = m; n++; } else { if (n >= 2) L.push({ von: start, bis: plus(m, -1), wochen: n }); n = 0; } }
      if (n >= 2) L.push({ von: start, bis: plus(ende, -1), wochen: n, offen: true });
      // Dauer genauer: die trainingsfreien Tage zwischen der letzten Einheit davor und der ersten danach – eine Pause von Donnerstag
      // bis Mittwoch sind fünf Wochen, auch wenn nur vier Kalenderwochen leer waren. Kurze Einheiten in der Pause unterbrechen sie nicht.
      const tage = A.map((e) => e.date).sort();
      L.forEach((p) => {
        const vor = tage.filter((d) => d < p.von).pop(), nach = p.offen ? null : tage.find((d) => d > p.bis); if (!vor || !nach) return;
        const frei = Math.round((ms(nach) - ms(vor)) / DAY) - 1;
        p.wochen = Math.max(p.wochen, Math.round(frei / 7)); p.frei_von = plus(vor, 1); p.frei_bis = plus(nach, -1);
      });
      return L;
    }
    const VO2_Q = { methode: 'Swain & Leutholtz, Med Sci Sports Exerc 1997', pause: 'Coyle et al., J Appl Physiol 1984 · Coyle et al., J Appl Physiol 1986 · Mujika & Padilla, Sports Med 2000', reiz: 'Swain & Franklin, Med Sci Sports Exerc 2002 · Helgerud et al., Med Sci Sports Exerc 2007', hitze: 'Périard et al., Physiol Rev 2021' };
    /* Die VO2max-Schätzung erklärt – allgemein und, wenn es eine Pause gab, an deinem Verlauf.
       o: { punkte: [{ date, vo2 }] (Schätzungen je Einheit), einheiten: [{ date, sport, min, z1_s … z5_s, label }], heute }
       → { jetzt, pause: { von, bis, wochen }, vor, tief, zurueck (Wochen), n, z5_min, z4_min, locker_pct, hart_n, anteil (Prozent des Stands vor der Pause),
            saetze: [{ id: 'was' | 'pause' | 'kurz' | 'warum' | 'grenzen' | 'vorsicht', titel, text, quelle }] } – 'pause' und 'kurz' nur, wenn es eine Pause gab */
    function vo2Erklaerung(o) {
      o = o || {}; const heute = o.heute, P = (o.punkte || []).filter((p) => p && p.date && zahl(p.vo2) != null).slice().sort((x, y) => (x.date < y.date ? -1 : 1)), E = (o.einheiten || []).filter((e) => e && e.date);
      const md = (L) => (L.length ? +median(L.map((p) => +p.vo2)).toFixed(1) : null), aus = { jetzt: heute ? md(P.filter((p) => p.date > plus(heute, -28))) : null, pause: null, saetze: [] }, S = aus.saetze;
      const PA = heute ? pausen(E, heute).filter((p) => !p.offen && p.bis >= plus(heute, -140)) : [], pa = PA[PA.length - 1] || null;
      S.push({ id: 'was', titel: 'Was die Zahl ist', text: 'Die VO2max sagt, wie viel Sauerstoff dein Körper pro Minute höchstens verwerten kann – die Größe deines Motors. Dreiklang misst sie nicht. Die App schätzt sie aus jedem Lauf ab 20 und jeder Ausfahrt ab 30 Minuten, wenn der Puls im mittleren Bereich lag: Sauerstoffbedarf deines Tempos oder deiner Watt, geteilt durch den Anteil deiner Pulsreserve, den du dafür gebraucht hast. Je mehr Tempo du pro Herzschlag bekommst, desto höher die Zahl.', quelle: VO2_Q.methode });
      if (pa) {
        const ab = plus(pa.bis, 1), seit = E.filter((e) => e.date >= ab && ['run', 'bike', 'swim'].includes(e.sport)), zeit = (k) => seit.reduce((s, e) => s + (+e[k] || 0), 0), zs = ['z1_s', 'z2_s', 'z3_s', 'z4_s', 'z5_s'].reduce((s, k) => s + zeit(k), 0);
        Object.assign(aus, { pause: { von: pa.von, bis: pa.bis, wochen: pa.wochen, frei_von: pa.frei_von || pa.von, frei_bis: pa.frei_bis || pa.bis }, zurueck: Math.max(1, Math.round((ms(heute) - ms(ab)) / (7 * DAY))), vor: md(P.filter((p) => p.date < pa.von && p.date >= plus(pa.von, -42))), tief: md(P.filter((p) => p.date >= ab).slice(0, 3)),
          n: seit.length, z5_min: Math.round(zeit('z5_s') / 60), z4_min: Math.round(zeit('z4_s') / 60), locker_pct: zs > 0 ? Math.round((100 * (zeit('z1_s') + zeit('z2_s'))) / zs) : null, hart_n: seit.filter((e) => ['VO2MAX', 'ANAEROBIC_CAPACITY', 'SPEED', 'SPRINT'].includes(String(e.label || '').toUpperCase())).length });
        if (aus.vor && aus.jetzt) aus.anteil = Math.round((100 * aus.jetzt) / aus.vor);
        const wo = aus.zurueck === 1 ? 'einer Woche' : aus.zurueck + ' Wochen';
        let t = 'Dreiklang erkennt eine Pause von ' + pa.wochen + ' Wochen: weniger als eine Stunde Ausdauer pro Woche. Seit ' + wo + ' trainierst du wieder.';
        if (aus.vor && aus.jetzt) t += ' Vor der Pause lag die Schätzung bei ' + dz(aus.vor) + (aus.tief && aus.tief < aus.jetzt - 0.4 ? ', in den ersten Einheiten danach bei ' + dz(aus.tief) : '') + ', jetzt bei ' + dz(aus.jetzt) + ' – ' + (aus.anteil >= 99 ? 'wieder auf dem alten Stand' : aus.anteil + ' % des alten Stands') + '.';
        else if (aus.jetzt) t += ' Aus der Zeit direkt vor der Pause fehlen Schätzungen zum Vergleich; jetzt liegt sie bei ' + dz(aus.jetzt) + '.';
        if (aus.n) t += ' Seitdem: ' + aus.n + ' Einheiten' + (aus.locker_pct != null ? ', ' + aus.locker_pct + ' % der Zeit in den Pulszonen 1 und 2' : '') + ', ' + (aus.z5_min < 1 ? 'keine Minute' : aus.z5_min + (aus.z5_min === 1 ? ' Minute' : ' Minuten')) + ' in Zone 5.' + (aus.z5_min < 15 && aus.anteil >= 92 ? ' Der Anstieg kommt also aus der Grundlage – nicht aus harten Intervallen.' : '');
        S.push({ id: 'pause', titel: 'Nach deiner Pause', text: t, quelle: '' });
        S.push({ id: 'kurz', titel: 'Kurz gesagt', text: 'In einer Pause sinkt zuerst das Blutvolumen: Der Puls steigt bei gleichem Tempo, die Schätzung fällt. Das kommt mit regelmäßigem, auch lockerem Training am schnellsten zurück. Langsamer erholt sich, was diese Zahl nicht zeigt – die Ausdauer der Muskeln, also deine Schwelle und die Puls-Drift auf langen Einheiten.', quelle: VO2_Q.pause });
      }
      S.push({ id: 'warum', titel: pa ? 'Warum sie ohne harte Intervalle steigt' : 'Wovon sie fällt und steigt',
        text: 'In einer Pause schrumpft zuerst das Blutvolumen: Das Herz wirft pro Schlag weniger aus, der Puls liegt bei gleichem Tempo höher – die Schätzung fällt. In drei Wochen ohne Training sind es rund 7 %, nach acht Wochen rund 16 %. Dieser Teil lässt sich am schnellsten zurückholen: Schon das Auffüllen des Blutvolumens brachte in einer Studie Schlagvolumen und VO2max fast auf den alten Stand – und regelmäßiges Training füllt es wieder auf. Harte Intervalle braucht es dafür nicht: In Trainingsstudien stieg die VO2max bei fitten Erwachsenen schon ab etwa 45 % der Pulsreserve – lockere Grundlage liegt meist darüber. Um über den alten Stand hinauszukommen, bringen harte Intervalle mehr als dieselbe Arbeit im lockeren Bereich.', quelle: VO2_Q.pause + ' · ' + VO2_Q.reiz });
      S.push({ id: 'grenzen', titel: 'Was die Zahl nicht zeigt', text: 'Sie beschreibt, wie groß der Motor ist – nicht, wie lange du ihn nutzen kannst. In einer Pause verlieren auch die Muskeln einen Teil ihrer Ausdauer-Enzyme, und bei gleichem Tempo steigen Puls und Laktat. Ob das zurück ist, zeigen deine Schwelle, die Puls-Drift auf langen Einheiten und die Effizienz besser als die VO2max. Für lange Rennen zählen genau diese Werte.', quelle: 'Coyle et al., J Appl Physiol 1984 · Coyle et al., J Appl Physiol 1985' });
      S.push({ id: 'vorsicht', titel: 'Wo die Schätzung schmeichelt', text: 'Kühles Wetter senkt den Puls bei gleichem Tempo, Hitze hebt ihn: Im Herbst steigt die Zahl, ohne dass sich der Motor ändert. Auch dein Ruhepuls steckt in der Formel – liegt er nach einer Pause höher, wird die Pulsreserve kleiner und die Schätzung etwas größer. Ein falscher Maximalpuls im Profil verschiebt alles. Lies deshalb den Verlauf über Wochen, nicht den einzelnen Wert.', quelle: VO2_Q.hitze });
      return aus;
    }

    return { TE_STUFEN, teStufe, teLage, teText, teMeldung, teEtikett, teSoll, teDeutung, teBilanz, TE_KANAL, PLAN_REIZ,
      WX_STD, wetterGruppen, wetterUrl, wetterAus, wetterSauber, wetterWort, wetterWirkung, luftdichte, feuchtkugel, wbgtSchatten, hitzeLauf, windBei, windAuf, radTempoWind, radWind, radLuft, laufWind, richtung, windWort, RICHTUNG_KURZ, KOERPER,
      tageszeit, balanceLauf, balanceRad, balanceVerlauf, gleicheStrecke, becken, ZIEL_SCHWIMM, schwimmen, KRAFT_KAT, REGION, kraftName, kraft, fazit, pausen, vo2Erklaerung, uhr };
  })();
  /* ==== Version 65: Deutung einer Einheit – Ende ==== */

  /* ==== Version 68: der Morgen-Push sagt, was „Dein Training heute“ sagt ====
     e: der Tag, den die App unter rechner.morgen ablegt (plan.js → morgenTag) · H: der Tune des Morgens { ampel, score, aktuell }.
     Dieselbe Reihenfolge wie in der App: deine Wahl (leichter, Regeneration) → Schmerz nach einer Einheit, wenn er strenger ist
     oder eine andere Sportart vorschlägt → Tune und Warnzeichen (Schutzmodus, Überlastung, Bein-Last) → ohne frischen Tune
     bei einer harten Einheit vorsichtig → wie geplant. → ein Satz (Text) oder null (dann bleibt der Push wie bisher). */
  const MT_RANG = { leichter: 1, regen: 2, pause: 3 };
  function morgenTraining(e, H) {
    if (!e || typeof e !== 'object') return null;
    const txt = (x) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 60) : '');
    const L = (x, n) => (Array.isArray(x) ? x.map(txt).filter(Boolean).slice(0, n || 2) : []);
    if (e.fertig) return null; // schon erledigt – der Push erzählt dann nichts über den Plan
    if (e.ruhe) return 'Heute Ruhetag – Erholung gehört zum Training.';
    if (e.frei) return 'Heute pausiert – nichts wird verschoben.';
    if (txt(e.renn)) return 'Renntag: ' + txt(e.renn) + ' – Splits, Watt-Grenzen und Verpflegung stehen auf deiner Race Card.';
    const t = txt(e.t), m = Math.round(+e.m || 0); if (!t) return null;
    const dauer = m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ' h' : m > 0 ? m + ' min' : '';
    const einheit = t + (dauer ? ', ' + dauer : ''), dazu = (L(e.n).length ? ' Außerdem: ' + L(e.n).join(', ') + '.' : '');
    const hinweis = txt(e.ph) ? ' ' + txt(e.ph) + '.' : '';
    if (e.w === 'leichter' || e.w === 'regen') return (e.w === 'regen' ? 'Heute nur Regeneration: ' : 'Heute leichter: ') + t + (L(e.wa).length ? ' – ' + L(e.wa).join(' · ') : '') + ' (deine Wahl).' + hinweis + dazu;
    const tune = H && H.ampel === 'rot' ? 2 : H && H.ampel === 'gelb' ? 1 : 0, x = e.x === 'rot' ? 2 : e.x === 'gelb' ? 1 : 0, st = Math.max(tune, x);
    if (MT_RANG[e.pv] && txt(e.pp) && (MT_RANG[e.pv] > st || e.ps)) return 'Heute: ' + einheit + '. Empfohlen: ' + txt(e.pp) + '. Hält der Schmerz an, ärztlich abklären.' + dazu;
    const grund = x > tune && txt(e.xg) ? ' (' + txt(e.xg) + ')' : '', selbst = e.w !== 'plan';
    if (st === 2) {
      const R = L(e.r); if (!R.length) return 'Heute: ' + einheit + '. Heute zählt Erholung' + grund + ' – nur locker.' + hinweis + dazu;
      return (e.ra && selbst ? 'Heute angepasst' + grund + ': ' + t + ' – ' : 'Heute: ' + einheit + '. Empfohlen' + grund + ': nur Regeneration – ') + R.join(' · ') + '.' + hinweis + dazu;
    }
    if (st === 1) {
      const Y = L(e.y); if (!Y.length) return 'Heute: ' + einheit + ' – wie geplant, am unteren Ende des Zielbereichs.' + hinweis + dazu;
      return (e.ya && selbst ? 'Heute angepasst' + grund + ': ' + t + ' – ' : 'Heute: ' + einheit + '. Empfohlen' + grund + ': leichter – ') + Y.join(' · ') + '.' + hinweis + dazu;
    }
    const frisch = !!(H && H.aktuell && H.score != null && ['gruen', 'gelb', 'rot'].includes(H.ampel));
    if (!frisch && e.h) return 'Heute: ' + einheit + '. Ohne Tune von heute ist „Leichter“ die vorsichtige Wahl – ein Check-in macht es genauer.' + hinweis + dazu;
    return 'Heute: ' + einheit + ' – wie geplant.' + hinweis + dazu;
  }

  /* ==== Version 68: Darmtraining – der nächste Schritt zum Kohlenhydrat-Ziel auf dem Rad ====
     Der Darm nimmt mehr Kohlenhydrate auf, wenn er es übt: nach zwei bis vier Wochen mit viel Kohlenhydraten im Training
     steigt die Aufnahme, Beschwerden werden seltener (Cox et al., J Appl Physiol 2010 · Costa et al., Appl Physiol Nutr
     Metab 2017 · Jeukendrup, Sports Med 2017). Deshalb Schritt für Schritt, etwa alle zwei Wochen einer – auf den Stufen, die der
     Check nach der Einheit anbietet (45, 60, 75, 90, 105, 120 g), damit du dein Ziel dort genau antippen kannst.
     L: lange Radeinheiten mit g/h, neueste zuerst · lo, hi: dein Zielbereich · wochen: Wochen bis zum Rennen (oder null).
     → null · { jetzt (Schnitt der letzten drei), lage: unter | im | ueber, ziel (nächstes Übungsziel), schritte, wochenNoetig, knapp } */
  function darmSchritt(L, lo, hi, wochen) {
    const G = (Array.isArray(L) ? L : []).map((r) => (r && r.g_h != null ? +r.g_h : NaN)).filter((x) => isFinite(x) && x >= 0).slice(0, 3);
    if (!G.length || !(+lo > 0) || !(+hi >= +lo)) return null;
    const jetzt = Math.round(G.reduce((a, b) => a + b, 0) / G.length);
    if (jetzt > +hi) return { jetzt, lage: 'ueber', ziel: null, n: G.length };
    if (jetzt >= +lo) return { jetzt, lage: 'im', ziel: null, n: G.length };
    const STUFEN = [30, 45, 60, 75, 90, 105, 120], weiter = (x) => Math.min(+lo, STUFEN.find((y) => y >= x + 5) || +lo);
    const ziel = weiter(jetzt); let schritte = 0; for (let x = jetzt; x < +lo && schritte < 20; schritte++) x = weiter(x);
    const wochenNoetig = schritte * 2;
    return { jetzt, lage: 'unter', ziel, n: G.length, schritte, wochenNoetig, knapp: wochen != null && wochen < wochenNoetig };
  }

  const motor = { CK_TAGS, top3, trend, zeitraum, wochen, momente, MONATE, bilanz, nachmittagstief, RUECKKEHR, rueckkehr, experimentVergleich, DAY, plus, montag, wtag, uhrzeit, minVon, median, wasserZiel, proteinZiel, schrittZiel, tagesFenster, tagesTyp, KH_STUFEN, khBedarf, schluessel, flasche, briefing, BEINE, beinLast, interferenz, BEDINGUNG, schweissRate, schweissProfil, matKat, materialStand, vergleich, mitOhne, wochenBilanz, wochenText, katVon, welch, bhQ, pWert, einfluss, einflussText, EINFLUSS_ZIELE, fruehwarnung, socialJetlag, TERMIN_ART, terminPlan, wetterTipps, fokusBlock, efTrend,
    PLAN_IF, einheitLast, lastKanaele, kanalDeutung, formPrognose, ueberlastung, khAnteil, rennVerlauf, PROG, leistungsPrognose, KRAFT, kraftAnteil, kraftEffekt,
    PROG_TYP, PROG_DOSIS, dosisFaktor, vo2Rad, vo2Lauf, formWort, // Version 56
    MARKER, W_TYP, DAUER_LEISTE, warumTyp, hartMin, warumDauer, warumWoche, warumRennen, warumEinheit, quantil, monateZurueck, metrik, laufPunkte, radPunkte, schwimmPunkte, entkopplungPunkte, regelmaessig, ANPASSUNG, ANPASSUNG_PAUSE, entwicklung, bestVergleich, entwicklungFakten,
    verlauf, technik, zielzeit, // Version 62
    deutung, // Version 65
    intervall, // Version 71
    ausdauer, // Version 71
    morgenTraining, darmSchritt }; // Version 68
  if (typeof module === 'object' && module && module.exports) module.exports = motor;
  else global.tfAlltagMotor = motor;
})(typeof window !== 'undefined' ? window : this);
