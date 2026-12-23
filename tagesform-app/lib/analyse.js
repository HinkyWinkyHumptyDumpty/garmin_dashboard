// Einheiten-Check: wertet die Sekundendaten einer Rad- oder Laufeinheit aus (Garmin „activity details“).
// Ergebnis: Intensitätsverteilung zu VT1/VT2, Normalized Power, Variabilität, Decoupling, Spitzen – und ein kurzer Befund.
// Version 62 (Auswertung 4): dazu der feine Verlauf mit allen Messwerten der Uhr, jeder Kilometer, der erkannte Aufbau
// (Intervalle, Tempoblöcke, Stufen), Anstiege, das Verhalten je Steigung, die Technik bei gleichem Tempo und die Ermüdung
// im Lauf – gerechnet in public/alltag-motor.js (verlauf), damit die App eigene Bereiche mit derselben Rechnung auswertet.
// Version 65 (Auswertung 5): dazu Balance links/rechts, Atmung, Leistungszonen und Zeit im Rennkorridor (Rad) sowie die
// Richtungen der Strecke je Viertel der Zeit – damit die App den Wind einordnen kann. Die GPS-Spur selbst wird nicht abgelegt.
const AM = require('../public/alltag-motor.js');
const SPORT = { cycling: 'rad', indoor_cycling: 'rad', virtual_ride: 'rad', road_biking: 'rad', gravel_cycling: 'rad', mountain_biking: 'rad', running: 'lauf', treadmill_running: 'lauf', trail_running: 'lauf', track_running: 'lauf', indoor_running: 'lauf', virtual_run: 'lauf', street_running: 'lauf' };
const VERSION = 6; // Version 69: dazu die Strecke als Form (serie.strecke) – ältere Auswertungen werden nach und nach neu gemacht

/* Aus Garmins Einheit: lief ein Workout der Uhr, nennt die Zusammenfassung Zahl und Dauer der aktiven Abschnitte –
   das hilft bei unregelmäßigen Intervallen (Pyramide). Dazu, was du nach der Einheit auf der Uhr angegeben hast. */
function ausEinheit(akt) {
  const out = {}; if (!akt || typeof akt !== 'object') return out;
  const sp = Array.isArray(akt.splitSummaries) ? akt.splitSummaries : [], typ = (t) => sp.find((x) => x && x.splitType === t);
  const aktiv = typ('INTERVAL_ACTIVE'), warm = typ('INTERVAL_WARMUP');
  if (aktiv && +aktiv.noOfSplits >= 2 && +aktiv.duration > 0) out.hinweis = { n: +aktiv.noOfSplits, s: +aktiv.duration / +aktiv.noOfSplits, ein: warm && +warm.duration > 0 ? +warm.duration : null };
  const s = akt.summaryDTO || {}, zahl = (x, lo, hi) => (x != null && isFinite(+x) && +x >= lo && +x <= hi ? +x : null);
  const rpe = zahl(s.directWorkoutRpe, 0, 100), feel = zahl(s.directWorkoutFeel, 0, 100), rh = zahl(s.recoveryHeartRate, 1, 120);
  if (rpe != null) out.rpe = Math.max(1, Math.round(rpe / 10)); // Garmin: 10 … 100
  if (feel != null) out.gefuehl = Math.round(feel / 25) + 1; // Garmin: 0, 25, 50, 75, 100 → 1 (sehr schwach) … 5 (sehr stark)
  if (rh != null) out.erholpuls = Math.round(rh); // Abfall in den zwei Minuten nach dem Stoppen
  return out;
}
// Das Wichtigste des Verlaufs für die Liste aller Einheiten (klein – die ganze Auswertung liegt im Verlauf der Einheit)
function kurzAus(V, sport) {
  const z = {}; if (!V) return z;
  if (V.ganz && V.ganz.auf != null) { z.auf = V.ganz.auf; z.ab = V.ganz.ab; }
  if (V.ganz && V.ganz.steh) z.steh_s = V.ganz.steh;
  if (V.ganz && V.ganz.sta) z.stamina = V.ganz.sta; // Schätzwerte der Uhr: Stamina am Anfang und Ende (%), Performance Condition am Ende
  if (V.ganz && V.ganz.pc != null) z.pc = V.ganz.pc;
  if (V.ab) { z.aufbau = V.ab.art; if (V.ab.art !== 'gleichmaessig') z.aufbau_text = V.ab.text; }
  if (sport === 'lauf' && V.tb && V.tb.length) z.tb = V.tb;
  if (V.bal) z.bal = V.bal; // Version 65: Balance (Prozent links), Atmung, Leistungszonen, Rennkorridor, Anteil ohne Druck
  if (V.atm) z.atm = V.atm;
  if (V.lst) { z.pz = V.lst.pz; z.roll_pct = V.lst.roll; if (V.lst.korr) z.korr = V.lst.korr; }
  if (V.kurs) z.strecke_art = V.kurs.art;
  if (V.er) { z.er = {}; ['kad', 'gct', 'vo', 'sl', 'hf'].forEach((k) => { if (V.er[k]) z.er[k] = [V.er[k].a, V.er[k].e]; }); z.er.p = V.er.p; }
  const I = V.ab && V.ab.art === 'intervalle' ? V.ab.teile.filter((t) => t.typ === 'int' && t.satz === 0) : [];
  if (I.length >= 3) { // der erste Satz: Zahl, mittleres Tempo, Streuung, Verlauf vom ersten zum letzten Drittel
    const wert = (t) => (sport === 'rad' ? t.w : t.p), W = I.map(wert).filter((x) => x > 0);
    if (W.length === I.length) {
      const m = W.reduce((s, x) => s + x, 0) / W.length, k = Math.max(1, Math.round(W.length / 3)), a = W.slice(0, k).reduce((s, x) => s + x, 0) / k, e = W.slice(-k).reduce((s, x) => s + x, 0) / k;
      z.iv = { n: I.length, text: V.ab.saetze[0] ? V.ab.saetze[0].text : '', m: +m.toFixed(1), cv: +((100 * Math.sqrt(W.reduce((s, x) => s + (x - m) ** 2, 0) / W.length)) / m).toFixed(1), verlauf: +((100 * (e - a)) / a).toFixed(1) };
    }
  }
  const flach = (V.st || []).find((x) => x.k === 2), hoch = (V.st || []).filter((x) => x.k > 2), s = hoch.reduce((q, x) => q + x.s, 0);
  if (flach && s >= 120) { // bergauf gegen flach: Watt und steigungsbereinigtes Tempo
    const gew = (k) => { const L = hoch.filter((x) => x[k] != null), w = L.reduce((q, x) => q + x.s, 0); return w ? L.reduce((q, x) => q + x[k] * x.s, 0) / w : null; };
    z.bg = { s: Math.round(s) }; if (flach.w && gew('w')) z.bg.w = [flach.w, Math.round(gew('w'))]; if (flach.gp && gew('gp')) z.bg.gp = [flach.gp, +gew('gp').toFixed(1)]; if (flach.hf && gew('hf')) z.bg.hf = [flach.hf, Math.round(gew('hf'))];
  }
  return z;
}

function spalten(det) {
  const idx = {};
  (det.metricDescriptors || []).forEach((m) => { idx[m.key] = m.metricsIndex; });
  const rows = det.activityDetailMetrics || [];
  const col = (k) => (idx[k] == null ? null : rows.map((r) => { const v = r.metrics[idx[k]]; return v == null || !isFinite(+v) ? null : +v; }));
  return {
    t: col('sumDuration') || col('sumElapsedDuration'), p: col('directPower'), hr: col('directHeartRate'),
    v: col('directGradeAdjustedSpeed') || col('directSpeed'), vroh: col('directSpeed'), cad: col('directDoubleCadence') || col('directBikeCadence') || col('directRunCadence'), temp: col('directAirTemperature'),
    lat: col('directLatitude'), lon: col('directLongitude'), dist: col('sumDistance'), // Version 69: nur für die Form der Strecke
  };
}

/* Version 69: die Strecke als Form. An beiden Enden 500 m weg (dort liegt meist dein Zuhause), dann ohne Koordinaten
   gespeichert: x/y in 10-m-Schritten relativ zur Mitte der Strecke, Norden oben, höchstens rund 160 Punkte. Dazu volle
   Kilometer als Marken. Drinnen, ohne GPS oder unter 2 km: keine Strecke. Die Länge und Breite selbst bleiben nirgends liegen. */
const DRINNEN_S = /^(indoor_|virtual_|treadmill|lap_swimming|pool)/;
function streckeAus(S, typ) {
  if (!S || !S.lat || !S.lon || !S.dist || DRINNEN_S.test(typ || '')) return null;
  const P = [];
  for (let i = 0; i < S.lat.length; i++) {
    const la = S.lat[i], lo = S.lon[i], d = S.dist[i];
    if (la == null || lo == null || d == null || !(Math.abs(la) <= 90 && Math.abs(lo) <= 180) || (la === 0 && lo === 0)) continue;
    if (P.length && d < P[P.length - 1][2]) continue; // Strecke läuft nur vorwärts
    P.push([la, lo, d]);
  }
  if (P.length < 30) return null;
  const d0 = P[0][2], d1 = P[P.length - 1][2];
  if (!(d1 - d0 >= 2000)) return null;
  const ab = d0 + 500, bis = d1 - 500, Q = P.filter((p) => p[2] >= ab && p[2] <= bis);
  if (Q.length < 20) return null;
  const la0 = Q.reduce((s, p) => s + p[0], 0) / Q.length, lo0 = Q.reduce((s, p) => s + p[1], 0) / Q.length;
  const kx = 111320 * Math.cos((la0 * Math.PI) / 180), ky = 110540;
  const M = Q.map((p) => [(p[1] - lo0) * kx, (p[0] - la0) * ky, p[2]]);
  const schritt = Math.max(25, (bis - ab) / 150), out = [M[0]];
  let letzt = M[0][2];
  for (const p of M) if (p[2] - letzt >= schritt) { out.push(p); letzt = p[2]; }
  if (out[out.length - 1] !== M[M.length - 1]) out.push(M[M.length - 1]);
  const km = []; let naechster = Math.ceil((ab - d0) / 1000) * 1000; // volle Kilometer ab Start der Aufzeichnung
  out.forEach((p, i) => { while (p[2] - d0 >= naechster && km.length < 400) { km.push(i, naechster / 1000); naechster += 1000; } });
  const xy = []; out.forEach((p) => { xy.push(Math.round(p[0] / 10), Math.round(p[1] / 10)); });
  return { v: 1, kuerzung_m: 500, von_km: +((ab - d0) / 1000).toFixed(2), bis_km: +((bis - d0) / 1000).toFixed(2), xy, km };
}

const r1 = (x, n = 1) => (x == null || !isFinite(x) ? null : +x.toFixed(n));
const f = (x, n = 1) => x.toFixed(n).replace('.', ',');

function analysiere(act, det, a, akt) { // akt (Version 62, seit Version 65 auch fürs Rad): Garmins Einheit mit der Zusammenfassung des Workouts
  const sport = SPORT[act.type];
  if (!sport) return null;
  const S = spalten(det), n = S.t ? S.t.length : 0;
  if (n < 30) return null;
  // Zeitgewichte: Abstand zur nächsten Messung, Pausen (> 10 s) zählen nicht
  const dt = S.t.map((t, i) => (i < n - 1 ? Math.max(0, Math.min(10, S.t[i + 1] - t)) : 1));
  const T = dt.reduce((s, x) => s + x, 0);
  if (T < 15 * 60) return null;
  const ftp = a.ftp_ref_w, vt1 = a.vt1_hf, vt2 = a.vt2_hf;
  const hasHr = S.hr && S.hr.filter((h) => h > 60).length > n * 0.5;
  const hasP = sport === 'rad' && S.p && S.p.filter((p) => p != null).length > n * 0.5;

  // 5-s-Blöcke: Grundlage für Normalized Power, Zonen und Spitzen
  const bins = []; let acc = 0, bp = 0, bv = 0, br = 0, bw = 0;
  for (let i = 0; i < n; i++) {
    const w = dt[i]; if (!w) continue;
    bp += (S.p && S.p[i] != null ? S.p[i] : 0) * w; bv += (S.v && S.v[i] != null ? S.v[i] : 0) * w; br += (S.vroh && S.vroh[i] != null ? S.vroh[i] : 0) * w; bw += w; acc += w;
    if (acc >= 5) { bins.push({ p: bp / bw, v: bv / bw, r: br / bw, w: bw }); acc = 0; bp = 0; bv = 0; br = 0; bw = 0; }
  }
  // 3-Zonen-Modell (Seiler): Rad mit Leistung (30-s-Mittel) zu 76 % / 100 % FTP, sonst Puls zu VT1/VT2
  const z = [0, 0, 0];
  if (hasP) {
    for (let i = 0; i < bins.length; i += 6) { const b = bins.slice(i, i + 6), w = b.reduce((s, x) => s + x.w, 0), m = b.reduce((s, x) => s + x.p * x.w, 0) / w; z[m < 0.76 * ftp ? 0 : m < ftp ? 1 : 2] += w; }
  } else if (hasHr) {
    for (let i = 0; i < n; i++) { const h = S.hr[i]; if (h > 60) z[h < vt1 ? 0 : h < vt2 ? 1 : 2] += dt[i]; }
  }
  const zt = z[0] + z[1] + z[2], fz = z.map((x) => (zt ? x / zt : 0));
  const hz = [0, 0, 0]; // Pulszonen, u. a. für Spitzen in lockeren Einheiten
  if (hasHr) for (let i = 0; i < n; i++) { const h = S.hr[i]; if (h > 60) hz[h < vt1 ? 0 : h < vt2 ? 1 : 2] += dt[i]; }
  const out = { id: act.id, v: VERSION, pk: profilKey(a), date: act.date, start: act.start, sport, typ_garmin: act.type, min: Math.round(T / 60), hf_daten: hasHr, z1_pct: Math.round(100 * fz[0]), z2_pct: Math.round(100 * fz[1]), z3_pct: Math.round(100 * fz[2]), z3_min: Math.round(z[2] / 60), z2_min: Math.round(z[1] / 60), zonen: hasP ? 'Leistung' : 'Puls', puls_vt2_min: Math.round(hz[2] / 60) };

  // Leistung (Rad): NP nach Coggan (30-s-Mittel hoch 4), Variabilität, Zeit über FTP, kurze Spitzen
  let ueberFtp = 0, spitzen = 0;
  if (hasP) {
    const roll = []; let np4 = 0, cnt = 0, sum = 0, wsum = 0;
    bins.forEach((b, i) => { roll.push(b.p); if (roll.length > 6) roll.shift(); sum += b.p * b.w; wsum += b.w; if (i >= 5) { const m = roll.reduce((s, x) => s + x, 0) / roll.length; np4 += m ** 4; cnt++; } });
    const np = cnt ? Math.pow(np4 / cnt, 0.25) : sum / wsum, avg = sum / wsum;
    for (let i = 0; i + 5 < bins.length; i += 6) { const m = bins.slice(i, i + 6).reduce((s, b) => s + b.p, 0) / 6; if (m > ftp) ueberFtp += 30; }
    bins.forEach((b) => { if (b.p > 1.2 * ftp) spitzen += b.w; });
    Object.assign(out, { np: Math.round(np), avg_w: Math.round(avg), vi: r1(np / Math.max(1, avg), 2), if: r1(np / ftp, 2), tss: Math.round((T / 3600) * (np / ftp) ** 2 * 100), ueber_ftp_min: Math.round(ueberFtp / 60), spitzen_s: Math.round(spitzen) });
  }
  // Tempo (Lauf): Zeit schneller als VT2-Tempo in 30-s-Blöcken, steigungsbereinigt wenn vorhanden
  let schnell = 0;
  if (sport === 'lauf' && S.v) {
    const vVt2 = 1000 / a.vt2_pace_s_km;
    for (let i = 0; i + 5 < bins.length; i += 6) { const m = bins.slice(i, i + 6).reduce((s, b) => s + (S.vroh ? b.r : b.v), 0) / 6; if (m > vVt2) schnell += 30; }
    out.schnell_min = Math.round(schnell / 60);
  }

  // Decoupling (Friel): Leistung bzw. Tempo pro Herzschlag, erste gegen zweite Hälfte, ohne die ersten 10 min
  const minDauer = sport === 'rad' ? 60 * 60 : 45 * 60;
  const vb = bins.map((b) => b.v).filter((v) => v > 1), vm = vb.reduce((s, x) => s + x, 0) / Math.max(1, vb.length);
  const vcv = vb.length ? Math.sqrt(vb.reduce((s, x) => s + (x - vm) ** 2, 0) / vb.length) / vm : 1;
  const gleichmaessig = hasP ? out.vi <= 1.08 : sport === 'lauf' && vcv <= 0.15;
  if (hasHr && gleichmaessig && T >= minDauer + 600 && (hasP || (sport === 'lauf' && S.v))) {
    let cum = 0; const half = (T - 600) / 2, h = [{ x: 0, hr: 0, w: 0 }, { x: 0, hr: 0, w: 0 }];
    for (let i = 0; i < n; i++) {
      cum += dt[i]; if (cum <= 600 || !(S.hr[i] > 60)) continue;
      const k = cum - 600 < half ? 0 : 1, x = sport === 'rad' ? S.p[i] || 0 : S.v[i] || 0;
      h[k].x += x * dt[i]; h[k].hr += S.hr[i] * dt[i]; h[k].w += dt[i];
    }
    if (h[0].w > 600 && h[1].w > 600) {
      const ef1 = h[0].x / h[0].hr, ef2 = h[1].x / h[1].hr;
      out.decoupling_pct = r1((100 * (ef1 - ef2)) / ef1, 1);
    }
  }
  if (S.cad) { const c = S.cad.filter((x) => x > 30); if (c.length) out.kadenz = Math.round(c.reduce((s, x) => s + x, 0) / c.length); }
  if (S.temp) { const c = S.temp.filter((x) => x != null); if (c.length) out.temp = Math.round(c.reduce((s, x) => s + x, 0) / c.length); }

  // Einordnung und Befund
  const lang = T >= 90 * 60, renntempo = hasP && out.if >= a.rad_if_min - 0.03 && out.if <= a.rad_if_max + 0.03 && out.vi <= 1.06 && lang;
  // Lauf: Puls entscheidet, schnelles Tempo zählt nur mit erhöhtem Puls (GPS-Ausreißer, Gefälle)
  const quali = fz[2] >= 0.08 || (hasP && ueberFtp >= 8 * 60) || (sport === 'lauf' && schnell >= 8 * 60 && (!hasHr || fz[1] + fz[2] >= 0.25));
  let typ;
  if (quali) typ = 'qualitaet';
  else if (renntempo) typ = 'renntempo';
  else if (fz[1] >= 0.35) typ = 'grauzone';
  else if (fz[0] >= 0.75) typ = 'locker';
  else typ = 'gemischt';
  const ego = typ === 'locker' && (hz[2] >= 120 || (hasP && spitzen >= 60) || (sport === 'lauf' && schnell >= 120));
  const dec = out.decoupling_pct, decTxt = dec == null ? '' : ' Decoupling ' + (dec <= 0 ? '≤ 0' : f(dec)) + ' %' + (dec < 5 ? ' – stabil.' : dec < 8 ? ' – erhöht.' : ' – hoch: Puls driftet deutlich.');
  let ton = 'gut', titel, text;
  if (typ === 'qualitaet') { titel = 'Qualitätseinheit'; text = hasP ? out.ueber_ftp_min + ' min über FTP, IF ' + f(out.if, 2) + ', ' + out.tss + ' TSS.' : [out.schnell_min ? out.schnell_min + ' min schneller als VT2-Tempo' : '', out.puls_vt2_min ? 'Puls ' + out.puls_vt2_min + ' min über VT2' : '', out.z2_min ? out.z2_min + ' min zwischen VT1 und VT2' : ''].filter(Boolean).slice(0, 2).join(', ') + '.'; }
  else if (typ === 'renntempo') { titel = 'Langdistanz-Renntempo'; text = 'IF ' + f(out.if, 2) + ', VI ' + f(out.vi, 2) + ' – im Korridor ' + Math.round(a.rad_if_min * 100) + '–' + Math.round(a.rad_if_max * 100) + ' %.' + decTxt; }
  else if (typ === 'grauzone') { ton = 'achtung'; titel = 'Grauzone'; text = out.z2_pct + ' % der Zeit ' + (hasP ? 'zwischen 76 und 100 % FTP' : 'zwischen VT1 und VT2') + ' – zu hart für Grundlage, zu locker für einen Intervallreiz.' + decTxt; }
  else if (ego) { ton = 'achtung'; titel = 'Locker mit Spitzen'; text = out.z1_pct + ' % unter VT1, aber ' + (sport === 'lauf' && schnell >= 120 ? out.schnell_min + ' min schneller als VT2-Tempo' : hasP && spitzen >= 60 ? Math.round(spitzen / 60) + ' min über 120 % FTP' : out.puls_vt2_min + ' min Puls über VT2') + '. Solche Spitzen kosten Erholung, ohne einen echten Reiz zu setzen.' + decTxt; }
  else if (typ === 'locker') { titel = hasP ? 'Locker – ruhig getreten' : 'Locker – sauber unter VT1'; text = out.z1_pct + ' % der Zeit ' + (hasP ? 'unter 76 % FTP.' : 'unter VT1.') + decTxt; }
  else { ton = 'neutral'; titel = 'Gemischt'; text = out.z1_pct + ' % locker, ' + out.z2_pct + ' % zwischen den Schwellen, ' + out.z3_pct + ' % darüber.' + decTxt; }
  if (dec != null && dec >= 8 && (typ === 'locker' || typ === 'renntempo')) ton = 'achtung';
  Object.assign(out, { typ, ego, ton, titel, text });

  // Verlauf für das Diagramm: höchstens 240 Punkte
  const step = Math.max(15, Math.ceil(T / 240));
  const serie = { m: [], p: [], hr: [], v: [] };
  { let st = null; try { st = streckeAus(S, act.type); } catch (e) { st = null; } if (st) serie.strecke = st; } // Version 69
  let c = 0, sp = 0, sh = 0, sv = 0, w = 0, wh = 0, start = 0;
  for (let i = 0; i < n; i++) {
    const d = dt[i]; if (!d) continue;
    sp += (S.p && S.p[i] != null ? S.p[i] : 0) * d; sv += (S.v && S.v[i] != null ? S.v[i] : 0) * d; w += d;
    if (S.hr && S.hr[i] > 60) { sh += S.hr[i] * d; wh += d; }
    c += d;
    if (c - start >= step || i === n - 1) {
      serie.m.push(r1((start + (c - start) / 2) / 60, 1)); serie.p.push(hasP ? Math.round(sp / w) : null); serie.hr.push(wh ? Math.round(sh / wh) : null); serie.v.push(S.v ? r1(sv / w, 2) : null);
      start = c; sp = 0; sh = 0; sv = 0; w = 0; wh = 0;
    }
  }
  // Version 62: der feine Verlauf mit Kilometern, Abschnitten, Anstiegen und Technik
  const G = ausEinheit(akt);
  let V = null; try { V = AM.verlauf.auswerten(det, { sport, elev_m: act.elev_m, elev_ab: act.elev_ab, hinweis: sport === 'lauf' ? G.hinweis : undefined, ftp: hasP ? ftp : null, korr: [a.rad_if_min, a.rad_if_max], vt1, vt2 }); } catch (e) { V = null; }
  if (V) { Object.assign(serie, { ver: VERSION, x: V.x, km: V.km, km_schritt: V.kmSchritt, ab: V.ab, an: V.an, st: V.st, er: V.er || null, ganz: V.ganz }); if (V.kurs) serie.kurs = V.kurs; Object.assign(out, kurzAus(V, sport)); }
  ['rpe', 'gefuehl', 'erholpuls'].forEach((k) => { if (G[k] != null) out[k] = G[k]; });
  return { analyse: out, serie };
}

// Ändern sich Schwellen oder FTP, werden Auswertungen nach und nach neu berechnet
const profilKey = (a) => [a.ftp_ref_w, a.vt1_hf, a.vt2_hf, a.vt2_pace_s_km, a.rad_if_min, a.rad_if_max].join('|');

module.exports = { analysiere, SPORT, VERSION, profilKey, ausEinheit, streckeAus };
