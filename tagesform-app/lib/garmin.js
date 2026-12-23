// Garmin Connect Personal API → Datensätze der App, je Nutzer mit dessen eigenem API-Schlüssel.
// Beim ersten Mal 12 Monate, danach jeweils die letzten 4 Wochen; Neues ersetzt Altes im abgefragten Zeitraum.
const crypto = require('crypto');
const { analysiere, analysiereBecken, BECKEN, SPORT, VERSION: AV, profilKey } = require('./analyse');
const FIT = require('./fit'); // Version 71: Garmins Originaldatei (Runden, Bahnen, Ziele)
const { profilFuer } = require('./profil');

const BASE = 'https://personal.connectapi.garmin.com';
const DAY = 864e5;
const KEEP_DAYS = 400;
const TZ = process.env.TF_TIMEZONE || 'Europe/Berlin';

const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date());
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);
const addDays = (d, n) => isoDay(Date.parse(d) + n * DAY);
const num = (x) => (x == null || x === '' || !isFinite(+x) ? null : +x);
const rnd = (x, n = 1) => (num(x) == null ? null : +(+x).toFixed(n));
const loc = (ms) => (ms ? new Date(ms).toISOString().slice(0, 16) : null); // Garmin liefert Ortszeit als Epoch
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// Version 28: kein Abruf hängt länger als 25 s (sonst wartet die ganze Aktualisierung auf eine einzige Antwort)
const ZEIT_MS = 25e3;
const mitZeit = () => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ZEIT_MS) : undefined);

/* ---------- Zugang ---------- */
// Version 66.1: Meldet Garmins Anmeldedienst einen Serverfehler (HTTP 500–504), versucht Dreiklang es noch zweimal kurz nacheinander
// und schreibt ins Protokoll, was Garmin zurückgeschickt hat: Status, Server, Cloudflare-Kennung, Art und Anfang der Antwort – nie den Schlüssel.
// Höchstens alle 10 Minuten kommt eine Gegenprobe mit einem erfundenen Schlüssel dazu: Antwortet Garmin darauf normal (401), erreicht dieser Server
// Garmin richtig und der Fehler entsteht erst bei der Ausgabe des Tokens; kommt auch dort 5xx, stört etwas zwischen diesem Server und Garmin.
const TOKEN_URL = BASE + '/personalapitoken-service/personal-api/personal-api-key/token';
let GEGENPROBE = 0;
const kopf = (r, k) => r.headers.get(k) || '-';
const antwortKurz = (t, key) => String(t || '').split(key).join('‹Schlüssel›').replace(/[A-Za-z0-9_.-]{40,}/g, '‹lang›').replace(/\s+/g, ' ').trim().slice(0, 160) || 'leer';
async function gegenprobe() {
  if (Date.now() - GEGENPROBE < 600e3) return;
  GEGENPROBE = Date.now();
  const zufall = (n, abc) => Array.from(crypto.randomBytes(n)).map((b) => abc[b % abc.length]).join('');
  const AN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const erfunden = zufall(4, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') + '_' + crypto.randomUUID() + '.' + crypto.randomUUID() + '.' + zufall(43, AN) + '.' + zufall(10, '0123456789');
  try {
    const r = await fetch(TOKEN_URL, { method: 'POST', headers: { Authorization: 'ApiKey ' + erfunden }, signal: mitZeit() });
    const t = await r.text().catch(() => '');
    console.error('Garmin-Gegenprobe mit erfundenem Schlüssel: HTTP ' + r.status + (r.status === 401 ? ' (normal)' : ' (auffällig)') + ' · ' + kopf(r, 'cf-ray') + ' · ' + kopf(r, 'content-type') + ' · ' + antwortKurz(t, erfunden));
  } catch (e) { console.error('Garmin-Gegenprobe ohne Antwort: ' + (e && e.name)); }
}
// Token für einen API-Schlüssel holen; wirft eine verständliche Meldung, wenn Garmin ablehnt
async function holeToken(schluessel) {
  const key = String(schluessel || '').trim();
  if (!key) throw Object.assign(new Error('Noch kein Garmin-Schlüssel – bitte unter Profil → Konto eintragen.'), { code: 'garmin_fehlt' });
  let r;
  for (let versuch = 1; ; versuch++) {
    try { r = await fetch(TOKEN_URL, { method: 'POST', headers: { Authorization: 'ApiKey ' + key }, signal: mitZeit() }); }
    catch (e) { throw Object.assign(new Error(e && (e.name === 'TimeoutError' || e.name === 'AbortError') ? 'Garmin antwortet nicht (Zeitüberschreitung bei der Anmeldung) – später noch einmal versuchen.' : 'Garmin ist gerade nicht erreichbar – deine Daten bleiben, wie sie sind. Später noch einmal versuchen.'), { code: 'garmin_netz' }); }
    if (r.status < 500 || r.status > 504) break;
    const t = await r.text().catch(() => '');
    console.error('Garmin-Anmeldung: HTTP ' + r.status + ' · Versuch ' + versuch + ' von 3 · ' + kopf(r, 'server') + ' · ' + kopf(r, 'cf-ray') + ' · ' + kopf(r, 'content-type') + ' · ' + antwortKurz(t, key));
    if (versuch === 1) await gegenprobe();
    if (versuch >= 3) throw Object.assign(new Error('Garmins Anmeldedienst meldet einen Serverfehler (HTTP ' + r.status + '). Deine gespeicherten Daten bleiben – Dreiklang versucht es beim nächsten Abruf wieder.'), { code: 'garmin_server' });
    await pause(versuch === 1 ? 1000 : 2500);
  }
  if (r.status === 401 || r.status === 403 || r.status === 400) throw Object.assign(new Error('Garmin lehnt diesen Schlüssel ab. Ist er vollständig kopiert? Sonst ist seine Laufzeit abgelaufen – dann in Garmin Connect einen neuen erstellen.'), { code: 'garmin_abgelehnt' });
  // Version 66.2: 404 heißt hier „diesen Schlüssel gibt es nicht mehr“ – Garmin löscht den alten, sobald ein neuer erstellt wird
  if (r.status === 404) throw Object.assign(new Error('Diesen Garmin-Schlüssel gibt es nicht mehr – vermutlich wurde inzwischen ein neuer erstellt. Bitte den aktuellen unter Profil → Konto eintragen.'), { code: 'garmin_abgelehnt' });
  if (!r.ok) throw new Error('Garmin-Anmeldung fehlgeschlagen (HTTP ' + r.status + ') – später noch einmal versuchen.');
  let t = (await r.text()).trim();
  if (t.startsWith('{')) { const j = JSON.parse(t); t = j.access_token || j.accessToken || j.token || ''; }
  if (!t) throw new Error('Garmin hat kein Token geliefert.');
  let exp = Date.now() + 20 * 3600e3;
  try { const p = JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()); if (p.exp) exp = Math.min(exp, p.exp * 1000); } catch (e) { /* kein lesbarer Ablauf */ }
  return { t, exp };
}

// Eine Verbindung je Nutzer: eigenes Token und eigene Drosselung.
// Garmin erlaubt 100 Abrufe pro Minute (danach 429 mit Retry-After). Wir bleiben bei 95 pro 60 s,
// höchstens 3 gleichzeitig; ist das Zeitbudget eines Abrufs erreicht, geht es beim nächsten Mal weiter.
const LIMIT = 95, FENSTER = 60e3;
function verbindung(schluessel, db) {
  let TOKEN = null, HARD = 0, active = 0, blockedUntil = 0;
  const starts = [], waiters = [], STATS = { abrufe: 0, wiederholt: 0, fehler: {} };
  async function token(fresh) {
    if (!fresh) {
      if (TOKEN) return TOKEN;
      const c = await db.get('garmin:token');
      if (c && c.exp > Date.now() + 10 * 60e3 && c.k === kennung) return (TOKEN = c.t);
    }
    const n = await holeToken(schluessel);
    await db.set('garmin:token', { t: n.t, exp: n.exp, k: kennung }, Math.max(60, Math.floor((n.exp - Date.now()) / 1000)));
    return (TOKEN = n.t);
  }
  const kennung = crypto.createHash('sha256').update(String(schluessel)).digest('base64url').slice(0, 10); // Token gehört zu genau diesem Schlüssel
  function release() { active--; const w = waiters.shift(); if (w) w(); }
  async function slot() { // false = Zeitbudget wäre überschritten
    while (active >= 3) await new Promise((r) => waiters.push(r));
    active++;
    for (;;) {
      const now = Date.now();
      while (starts.length && starts[0] <= now - FENSTER) starts.shift();
      const at = Math.max(blockedUntil, starts.length >= LIMIT ? starts[0] + FENSTER + 50 : 0);
      if (at <= now) { starts.push(now); return true; }
      if (HARD && at > HARD) { release(); return false; }
      await pause(at - now);
    }
  }
  // undefined = Abruf fehlgeschlagen (oder Zeitbudget aufgebraucht), null = keine Daten
  async function get(path, roh) { // roh (Version 71): die Datei als Bytes statt JSON – { fehlt: Status }, wenn Garmin sie nicht herausgibt
    let renewed = false;
    for (let i = 0; i < 6; i++) {
      if ((HARD && Date.now() > HARD) || !(await slot())) { STATS.fehler.zeit = (STATS.fehler.zeit || 0) + 1; return undefined; }
      let r = null, err = null;
      try { STATS.abrufe++; r = await fetch(BASE + path, { headers: { Authorization: 'Bearer ' + (await token()), Accept: roh ? '*/*' : 'application/json' }, signal: mitZeit() }); }
      catch (e) { err = e; if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) { err = null; STATS.zeitueber = (STATS.zeitueber || 0) + 1; } } // Zeitüberschreitung: wie ein Netzfehler noch einmal versuchen
      finally { release(); }
      if (err && err.code) throw err; // Schlüssel fehlt oder wird abgelehnt: nicht weiter versuchen
      if (!r) { STATS.wiederholt++; await pause(1000 * (i + 1)); continue; }
      if (r.status === 204) return null;
      if (r.ok && roh) { try { return Buffer.from(await r.arrayBuffer()); } catch (e) { STATS.wiederholt++; await pause(1000 * (i + 1)); continue; } }
      if (r.ok) { const txt = await r.text(); try { return txt.trim() ? JSON.parse(txt) : null; } catch (e) { return undefined; } }
      if (r.status === 401 && !renewed) { renewed = true; await token(true); i--; continue; }
      if (r.status === 429) { // Limit erreicht: alle Abrufe dieses Schlüssels gemeinsam pausieren
        STATS.wiederholt++;
        const ra = +r.headers.get('retry-after');
        blockedUntil = Math.max(blockedUntil, Date.now() + (ra > 0 && ra <= 120 ? ra * 1000 + 300 : 15000));
        if (i === 5) STATS.fehler[429] = (STATS.fehler[429] || 0) + 1;
        continue;
      }
      if ([500, 502, 503, 504].includes(r.status)) { STATS.wiederholt++; await pause(1000 * (i + 1)); if (i === 5) STATS.fehler[r.status] = (STATS.fehler[r.status] || 0) + 1; continue; }
      if (roh && r.status >= 400 && r.status < 500) return { fehlt: r.status }; // zählt nicht als Lücke: Die Auswertung geht auch ohne Datei
      if (r.status !== 404) STATS.fehler[r.status] = (STATS.fehler[r.status] || 0) + 1;
      return r.status === 404 ? null : undefined;
    }
    return undefined;
  }
  return {
    get, token, STATS,
    setHard(t) { HARD = t; },
    bereitIn: () => Math.max(0, Math.ceil((Math.max(blockedUntil, starts.length >= LIMIT ? starts[0] + FENSTER : 0) - Date.now()) / 1000)),
  };
}

async function pool(tasks, n) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, tasks.length) }, async () => { while (i < tasks.length) { const k = i++; await tasks[k](); } }));
}
function ranges(from, to, n) {
  const out = []; let d = from;
  while (d <= to) { const e = addDays(d, n - 1) < to ? addDays(d, n - 1) : to; out.push([d, e]); d = addDays(e, 1); }
  return out;
}

/* ---------- Umformen: gleiche Spalten wie im Dashboard ---------- */
// Version 58: welche Spalten aus welcher Garmin-Quelle kommen – damit eine Quelle nur ihre eigenen Werte ersetzt
const FELD = {
  hrv: ['hrv', 'hrv_peak', 'hrv_status', 'hrv_bal_lo', 'hrv_bal_hi'],
  schlaf: ['sleep_s', 'deep_s', 'light_s', 'rem_s', 'awake_s', 'sleep_start', 'sleep_end', 'sleep_need_min', 'sleep_score', 'sleep_resp', 'sleep_hr', 'sleep_spo2', 'sleep_stress', 'awake_count'],
  tag: ['rhr', 'hr_min', 'hr_max_day', 'stress_avg', 'worn_h', 'steps', 'kcal_active', 'kcal_total', 'kcal_zufuhr', 'bb_max', 'bb_min', 'bb_charged', 'bb_drained', 'im_moderate', 'im_vigorous', 'wasser_ml', 'schweiss_ml'],
};
function dayRows(hrv, sleep, daily) {
  const days = {};
  const row = (d) => (days[d] = days[d] || { date: d });
  hrv.forEach((h) => {
    if (!h || !h.calendarDate) return; const b = h.baseline || {};
    Object.assign(row(h.calendarDate), { hrv: h.lastNightAvg ?? null, hrv_peak: h.lastNight5MinHigh ?? null, hrv_status: h.status ?? null, hrv_bal_lo: b.balancedLow ?? null, hrv_bal_hi: b.balancedUpper ?? null });
  });
  sleep.forEach((s) => {
    if (!s || !s.calendarDate || !s.sleepTimeSeconds) return; const ov = (s.sleepScores || {}).overall || {};
    Object.assign(row(s.calendarDate), {
      sleep_s: s.sleepTimeSeconds, deep_s: s.deepSleepSeconds ?? null, light_s: s.lightSleepSeconds ?? null, rem_s: s.remSleepSeconds ?? null, awake_s: s.awakeSleepSeconds ?? null,
      sleep_start: loc(s.sleepStartTimestampLocal), sleep_end: loc(s.sleepEndTimestampLocal), sleep_need_min: (s.sleepNeed || {}).actual ?? null, sleep_score: ov.value ?? null,
      sleep_resp: rnd(s.averageRespirationValue), sleep_hr: rnd(s.avgHeartRate), sleep_spo2: rnd(s.averageSpO2Value), sleep_stress: rnd(s.avgSleepStress), awake_count: s.awakeCount ?? null,
    });
  });
  daily.forEach((x) => {
    if (!x || !x.calendarDate) return;
    const hr = x.heartRate || {}, st = x.stress || {}, bb = x.bodyBattery || {}, steps = (x.movement || {}).steps || {}, im = x.intensityMinutes || {}, kc = x.calories || {}, hy = x.hydration || {};
    Object.assign(row(x.calendarDate), {
      rhr: hr.restingValue ?? null, hr_min: hr.minValue ?? null, hr_max_day: hr.maxValue ?? null, stress_avg: st.avgLevel ?? null, worn_h: rnd((st.totalDurationInMillis || 0) / 3.6e6),
      steps: steps.value ?? null, kcal_active: kc.burnedActive ?? null, kcal_total: kc.burnedTotal ?? null, kcal_zufuhr: num(kc.consumedValue ?? kc.consumedTotal ?? kc.consumed),
      bb_max: bb.maxValue ?? null, bb_min: bb.minValue ?? null, bb_charged: bb.chargedValue ?? null, bb_drained: bb.drainedValue ?? null,
      im_moderate: im.moderate ?? null, im_vigorous: im.vigorous ?? null, wasser_ml: num(hy.valueInML), schweiss_ml: num(hy.sweatLossInML),
    });
  });
  return days;
}

const MMP = [1, 2, 5, 10, 20, 30, 60, 120, 300, 600, 1200, 1800, 3600, 7200, 18000];
/* Version 65: was Garmin zu einer Einheit sonst noch liefert – abgelegt nur, wenn es da ist (die Liste bleibt klein).
   Trainingseffekt: Hauptnutzen und Meldungen · Balance links (Rad: Leistung, Laufen: Bodenkontaktzeit) · Atmung · Temperatur des Geräts ·
   Startpunkt auf rund einen Kilometer gerundet (für das Wetter und zum Wiedererkennen einer Strecke), Ort, mittlere Höhe, Zeitzone ·
   Schwimmen: Züge, Runden · Kraft: erkannte Übungen mit Sätzen, Wiederholungen, Gewicht.
   s: Garmins Zusammenfassung (Abschnitte eines Multisports) – dort heißen einige Felder anders. */
const DRINNEN = /^(indoor_|virtual_|treadmill|lap_swimming|strength|yoga|pilates|hiit|stair|elliptical|fitness_equipment|breathwork|cardio|floor_climbing|jump_rope)/;
const text = (x, n) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : null);
function mehr(r, a, typ) {
  const setze = (k, v) => { if (v != null && v !== '') r[k] = v; }, zw = (x, lo, hi, n) => { const v = num(x); return v != null && v > lo && v < hi ? rnd(v, n) : null; };
  const lab = text(a.trainingEffectLabel, 24); if (lab && lab !== 'UNKNOWN') r.te_label = lab.toUpperCase();
  setze('te_msg_a', text(a.aerobicTrainingEffectMessage, 48)); setze('te_msg_b', text(a.anaerobicTrainingEffectMessage, 48));
  setze('lr_links', zw(a.avgLeftBalance != null ? a.avgLeftBalance : a.leftBalance, 20, 80, 1)); setze('gct_bal', zw(a.avgGroundContactBalance != null ? a.avgGroundContactBalance : a.groundContactBalanceLeft, 40, 60, 1));
  setze('atem', zw(a.avgRespirationRate, 5, 80, 1)); setze('atem_max', zw(a.maxRespirationRate, 5, 90, 0));
  setze('temp_min', zw(a.minTemperature, -40, 60, 0)); setze('temp_max', zw(a.maxTemperature, -40, 60, 0));
  setze('max_w', zw(a.maxPower, 0, 3000, 0)); setze('p20max', zw(a.max20MinPower != null ? a.max20MinPower : a.maxPowerTwentyMinutes, 0, 1000, 0));
  const lat = num(a.startLatitude), lon = num(a.startLongitude);
  if (lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon) && !DRINNEN.test(typ || '')) { r.lat = rnd(lat, 2); r.lon = rnd(lon, 2); }
  setze('ort', text(a.locationName, 40));
  if (a.deviceId != null && /^\d{1,20}$/.test(String(a.deviceId))) r.geraet_id = String(a.deviceId); // Version 69: welches Gerät aufgezeichnet hat – für „Garmin [Gerät]“
  const h0 = num(a.minElevation), h1 = num(a.maxElevation); if (h0 != null && h1 != null && h0 > -500 && h1 < 9000) r.hoehe_m = Math.round((h0 + h1) / 20) * 10;
  const tl = Date.parse(String(a.startTimeLocal || '').replace(' ', 'T') + 'Z'), tg = Date.parse(String(a.startTimeGMT || '').replace(' ', 'T') + 'Z');
  if (isFinite(tl) && isFinite(tg) && Math.abs(tl - tg) <= 15 * 3600e3) r.tz_min = Math.round((tl - tg) / 60e3);
  if (/run|cycl|ride|biking/.test(typ || '')) setze('lc', zw(a.lapCount, 1, 2000, 0)); // Version 71: Zahl der Runden – ab zwei lohnt der Blick in die Originaldatei
  if (/swim/.test(typ || '')) { setze('zuege', zw(a.strokes != null ? a.strokes : a.totalNumberOfStrokes, 0, 100000, 0)); setze('runden', zw(a.lapCount, 0, 2000, 0)); }
  const S = Array.isArray(a.summarizedExerciseSets) ? a.summarizedExerciseSets : [];
  if (S.length) { // Gewichte liefert Garmin in Gramm, die Dauer in Millisekunden
    r.saetze = S.filter((x) => x && typeof x.category === 'string' && /^[A-Z_]{2,40}$/.test(x.category)).slice(0, 14).map((x) => [x.category, Math.max(0, Math.round(+x.sets || 0)), Math.max(0, Math.round(+x.reps || 0)), +((+x.maxWeight || 0) / 1000).toFixed(1), Math.round((+x.volume || 0) / 1000), Math.round((+x.duration || 0) / 1000)]);
    setze('saetze_n', zw(a.activeSets != null ? a.activeSets : a.totalSets, 0, 500, 0)); setze('wdh_n', zw(a.totalReps != null ? a.totalReps : a.totalExerciseReps, 0, 20000, 0));
  }
  return r;
}
function activityRow(a) {
  const t = (a.activityType || {}).typeKey, st = a.startTimeLocal || '';
  const r = {
    id: String(a.activityId), parent_id: null, is_parent: !!(a.isParent || t === 'multi_sport'), date: st.slice(0, 10), start: st.slice(0, 16).replace(' ', 'T'), type: t, name: a.activityName || '',
    dur_s: rnd(a.duration, 0), moving_s: rnd(a.movingDuration, 0), elapsed_s: rnd(a.elapsedDuration, 0), dist_m: rnd(a.distance, 0), elev_m: rnd(a.elevationGain, 0), elev_ab: rnd(a.elevationLoss, 0), avg_hr: rnd(a.averageHR, 0), max_hr: rnd(a.maxHR, 0), bb_diff: a.differenceBodyBattery ?? null,
    avg_w: rnd(a.avgPower, 0), np_w: rnd(a.normPower, 0), garmin_tss: rnd(a.trainingStressScore), garmin_if: rnd(a.intensityFactor, 3), te_aer: a.aerobicTrainingEffect ?? null, te_ana: a.anaerobicTrainingEffect ?? null, garmin_load: rnd(a.activityTrainingLoad),
    z1_s: rnd(a.hrTimeInZone_1, 0), z2_s: rnd(a.hrTimeInZone_2, 0), z3_s: rnd(a.hrTimeInZone_3, 0), z4_s: rnd(a.hrTimeInZone_4, 0), z5_s: rnd(a.hrTimeInZone_5, 0),
    speed: rnd(a.averageSpeed, 3), gap_speed: rnd(a.avgGradeAdjustedSpeed, 3), run_cad: rnd(a.averageRunningCadenceInStepsPerMinute), step_cm: rnd(a.avgStrideLength), gct_ms: rnd(a.avgGroundContactTime), vo_cm: rnd(a.avgVerticalOscillation), vr_pct: rnd(a.avgVerticalRatio, 2),
    bike_cad: rnd(a.averageBikingCadenceInRevPerMinute), swim_cad: rnd(a.averageSwimCadenceInStrokesPerMinute), swolf: rnd(a.averageSwolf), pool_m: rnd(a.poolLength),
    zuege_laenge: rnd(a.avgStrokes), laengen: a.activeLengths ?? null, fs100: rnd(a.fastestSplit_100), fs400: rnd(a.fastestSplit_400), schweiss_ml: rnd(a.waterEstimated, 0),
  };
  MMP.forEach((s) => { r['p' + s] = a['maxAvgPower_' + s] ?? null; });
  return mehr(r, a, t);
}
function childRow(c) {
  const s = c.summaryDTO || {}, st = (s.startTimeLocal || '').slice(0, 16), run = c.childType === 'running';
  return mehr({
    id: String(c.childId), parent_id: String(c.parentId), is_parent: false, date: st.slice(0, 10), start: st, type: c.childType, name: c.activityName || '',
    dur_s: rnd(s.duration, 0), moving_s: rnd(s.movingDuration, 0), elapsed_s: rnd(s.elapsedDuration, 0), dist_m: rnd(s.distance, 0), elev_m: rnd(s.elevationGain, 0), elev_ab: rnd(s.elevationLoss, 0), avg_hr: rnd(s.averageHR, 0), max_hr: rnd(s.maxHR, 0), bb_diff: s.differenceBodyBattery ?? null,
    avg_w: run ? null : rnd(s.averagePower, 0), np_w: run ? null : rnd(s.normalizedPower, 0), garmin_tss: rnd(s.trainingStressScore), garmin_if: rnd(s.intensityFactor, 3), te_aer: s.trainingEffect ?? null, te_ana: s.anaerobicTrainingEffect ?? null, garmin_load: rnd(s.activityTrainingLoad),
    speed: rnd(s.averageSpeed, 3), gap_speed: rnd(s.avgGradeAdjustedSpeed, 3), run_cad: rnd(s.averageRunCadence), step_cm: rnd(s.strideLength), gct_ms: rnd(s.groundContactTime), vo_cm: rnd(s.verticalOscillation), vr_pct: rnd(s.verticalRatio, 2),
    bike_cad: rnd(s.averageBikeCadence), swim_cad: rnd(s.averageSwimCadence), swolf: rnd(s.averageSWOLF), zug_m: rnd(s.averageStrokeDistance, 2), p1200: run ? null : rnd(s.maxPowerTwentyMinutes, 0), schweiss_ml: rnd(s.waterEstimated, 0),
  }, Object.assign({ locationName: c.locationName }, s), c.childType); // Version 65
}
/* Version 69: Garmins Gerätenamen – für die Angabe „Garmin [Gerät]“ neben Garmin-Daten (Garmin API Brand Guidelines).
   Nur Kennung, Name und Art; nichts sonst. Kennt die Schnittstelle die Geräte nicht, bleibt es bei „Garmin“. */
const geraetArt = (n) => (/index|waage|scale/i.test(n) ? 'waage' : /edge|radcomputer/i.test(n) ? 'rad' : /hrm|brustgurt|pod/i.test(n) ? 'sensor' : 'uhr');
function geraeteListe(G) {
  const L = Array.isArray(G) ? G : G && Array.isArray(G.devices) ? G.devices : null;
  if (!L) return null;
  const out = [];
  for (const x of L.slice(0, 20)) {
    if (!x || typeof x !== 'object') continue;
    const id = x.deviceId != null && /^\d{1,20}$/.test(String(x.deviceId)) ? String(x.deviceId) : null;
    const roh = text(x.productDisplayName, 40) || text(x.displayName, 40) || text(x.deviceTypeSimpleName, 40) || text(x.partNumberDisplayName, 40);
    const name = roh ? roh.replace(/^Garmin\s+/i, '').replace(/[^\p{L}\p{N} .+\-]/gu, '').trim().slice(0, 32) : null;
    if (!id || !name) continue;
    out.push({ id, name, art: geraetArt(name), primaer: !!(x.primaryActivityTrackerIndicator || x.primary) });
  }
  return out.length ? out : null;
}
function weightRow(x) {
  const w = x.latestWeight || {};
  if (!w.weight) return null;
  return { date: x.summaryDate, kg: rnd(w.weight / 1000, 1), fett_pct: rnd(w.bodyFat), wasser_pct: rnd(w.bodyWater), muskel_kg: w.muscleMass ? rnd(w.muscleMass / 1000, 1) : null, messungen: x.numOfWeightEntries ?? null };
}

// Ernährungsprotokoll (Garmin Connect+): mealDetails[].loggedFoods[] – Nährwerte je Eintrag aufsummiert.
const NUTR = { kcal: /^(calories|kcal|energy|totalCalories)$/i, kh: /^(carbs|carbohydrates?|totalCarbs?|carbohydrate)$/i, eiweiss: /^(proteins?|totalProtein)$/i, fett: /^(fats?|totalFats?)$/i };
const TIME = /^(logTime|loggedTime|consumedTime|timestamp|logTimestamp|loggedAt|time|dateTime|logDateTime)(Local|GMT)?$/i;
function pickNum(o, re, depth = 0) {
  if (!o || typeof o !== 'object' || depth > 3) return null;
  for (const k of Object.keys(o)) if (re.test(k) && num(o[k]) != null) return +o[k];
  for (const k of Object.keys(o)) if (!/goal|target|remain|recommend/i.test(k) && o[k] && typeof o[k] === 'object') { const v = pickNum(o[k], re, depth + 1); if (v != null) return v; }
  return null;
}
function pickTime(o) {
  for (const k of Object.keys(o || {})) if (TIME.test(k) && o[k]) { const v = o[k]; const t = typeof v === 'number' ? new Date(v).toISOString().slice(0, 16) : String(v).slice(0, 16).replace(' ', 'T'); if (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)) return t; }
  return null;
}
function nutritionRow(d, log) {
  if (!log || typeof log !== 'object') return null;
  const foods = [];
  (log.mealDetails || []).forEach((m) => ((m && m.loggedFoods) || []).forEach((f) => foods.push(f)));
  (log.foodLogs || []).forEach((f) => foods.push(f));
  if (!foods.length) return null;
  const row = { date: d, eintraege: foods.length, kcal: 0, kh_g: 0, eiweiss_g: 0, fett_g: 0, zeiten: [] };
  foods.forEach((f) => {
    const kh = pickNum(f, NUTR.kh) || 0;
    row.kcal += pickNum(f, NUTR.kcal) || 0; row.kh_g += kh; row.eiweiss_g += pickNum(f, NUTR.eiweiss) || 0; row.fett_g += pickNum(f, NUTR.fett) || 0;
    const t = pickTime(f); if (t && kh > 0) row.zeiten.push([t, Math.round(kh)]);
  });
  ['kcal', 'kh_g', 'eiweiss_g', 'fett_g'].forEach((k) => { row[k] = Math.round(row[k]); });
  row.felder = Object.keys(foods[0]).slice(0, 30).join(','); // nur Feldnamen, für spätere Anpassungen
  return row;
}

/* ---------- Aktualisieren ---------- */
// Ein Abruf holt immer die letzten 4 Wochen. Beim ersten Import (oder „12 Monate neu laden“) kommen ältere
// 4-Wochen-Blöcke dazu, solange das Zeitbudget reicht – der nächste Abruf macht genau dort weiter.
// budgetMs: Browser kurz (Antwort unter einer Minute), Cron lang.
async function refresh({ db, schluessel, full, budgetMs, kurz } = {}) {
  if (kurz && !full) return kurzAbruf({ db, schluessel, budgetMs });
  const t0 = Date.now(), budget = budgetMs || 220e3, deadline = t0 + budget;
  const g = verbindung(schluessel, db), get = (p, roh) => g.get(p, roh);
  g.setHard(t0 + budget + 12e3);
  await g.token();
  const prev = {};
  for (const k of ['garmin_tage', 'garmin_einheiten', 'garmin_gewicht', 'garmin_ernaehrung']) prev[k] = (await db.get('data:' + k)) || [];
  const prevStand = (await db.get('data:stand')) || {};
  const to = today(), target = addDays(to, -364), keepFrom = addDays(to, -KEEP_DAYS), recentFrom = addDays(to, -27);
  const neu = !!full || !prev.garmin_tage.length;
  let importAb = neu ? recentFrom : prevStand.import_ab && prevStand.import_ab > target ? prevStand.import_ab : target;

  // Tageswerte und Gewicht je 4-Wochen-Block
  const tage = new Map(prev.garmin_tage.map((r) => [r.date, r]));
  const gewicht = new Map(prev.garmin_gewicht.map((r) => [r.date, r]));
  let fehler = 0, zones;
  async function block(s, e) {
    const res = await Promise.all([
      get(`/hrv-service/hrv/daily/${s}/${e}`), get(`/sleep-service/sleep/dailySleepSummariesByDate?startDate=${s}&endDate=${e}`),
      get(`/usersummary-service/v2/dailysummaries?startDate=${s}&endDate=${e}`), get(`/weight-service/weight/range/${s}/${e}?includeAll=true`),
    ]);
    const [h, sl, d, w] = res, ok = res.every((x) => x !== undefined);
    if (!ok) fehler++;
    const H = (h && h.hrvSummaries) || [], SL = Array.isArray(sl) ? sl : [], D = (d && d.data) || [];
    const days = dayRows(H, SL, D);
    // Version 58: je Quelle ersetzen – und nur, wenn sie für diesen Zeitraum überhaupt etwas geliefert hat. Vorher löschte eine leere
    // Antwort (204 oder 404 von einem Garmin-Dienst) alle Werte des Blocks: Dann fehlte vier Wochen lang die HRV, und Tune hatte Lücken.
    [...tage.keys()].forEach((k) => {
      if (k < s || k > e) return;
      const alt = Object.assign({}, tage.get(k));
      [[h, H, FELD.hrv], [sl, SL, FELD.schlaf], [d, D, FELD.tag]].forEach(([roh, L, felder]) => { if (roh !== undefined && L.length) felder.forEach((f) => { delete alt[f]; }); });
      if (Object.keys(alt).some((f) => f !== 'date' && alt[f] != null)) tage.set(k, alt); else tage.delete(k);
    });
    Object.values(days).forEach((r) => tage.set(r.date, Object.assign({}, tage.get(r.date) || {}, r)));
    if (w !== undefined) { [...gewicht.keys()].forEach((k) => { if (k >= s && k <= e) gewicht.delete(k); }); ((w && w.dailyWeightSummaries) || []).map(weightRow).filter(Boolean).forEach((r) => gewicht.set(r.date, r)); }
    return { ok, days };
  }
  const nut = {}, side = [async () => { zones = await get('/biometric-service/heartRateZones/v2'); }];
  for (let k = 0; k < (neu ? 21 : 10); k++) { const d = addDays(to, -k); side.push(async () => { nut[d] = await get(`/nutrition-service/food/logs/${d}`); }); }
  const [recent] = await Promise.all([block(recentFrom, to), pool(side, 3)]);
  if (!recent.ok && !tage.size) throw new Error('Garmin antwortet gerade nicht – später noch einmal versuchen.');
  // ältere Blöcke rückwärts, solange etwa die Hälfte des Budgets übrig ist
  while (importAb > target && Date.now() < t0 + budget * 0.5) {
    const e = addDays(importAb, -1), s = addDays(e, -27) < target ? target : addDays(e, -27);
    const r = await block(s, e);
    if (!r.ok) break; // lückenlos bleiben: beim nächsten Mal hier weiter
    importAb = s;
  }

  const tTage = Date.now();
  // Einheiten: Liste bis zum ältesten importierten Tag
  const listFrom = importAb < recentFrom ? importAb : recentFrom;
  const acts = []; let oldest = '9999', listOk = true;
  for (let start = 0; start < 3000; start += 100) {
    const page = await get(`/activitylist-service/activities/search/activities?start=${start}&limit=100`);
    if (page === undefined) { listOk = false; break; }
    if (!Array.isArray(page) || !page.length) break;
    acts.push(...page);
    page.forEach((a) => { if ((a.startTimeLocal || '9999') < oldest) oldest = a.startTimeLocal; });
    if (oldest.slice(0, 10) < listFrom || page.length < 100) break;
  }
  const tListe = Date.now();
  // Multisport: Abschnitte einzeln holen; unvollständige Einheiten werden beim nächsten Abruf ergänzt
  const prevById = new Map(prev.garmin_einheiten.map((r) => [r.id, r])), stored = {};
  prev.garmin_einheiten.forEach((r) => { if (r.parent_id) (stored[r.parent_id] = stored[r.parent_id] || new Set()).add(r.id); });
  const complete = (id) => { const p = prevById.get(id); return !!p && p.kinder_n != null && (stored[id] ? stored[id].size : 0) >= p.kinder_n; };
  const parents = acts.filter((a) => (a.isParent || (a.activityType || {}).typeKey === 'multi_sport') && !complete(String(a.activityId)) && (a.startTimeLocal || '') >= keepFrom);
  const inList = new Set(acts.map((a) => String(a.activityId)));
  prev.garmin_einheiten.forEach((r) => { if (r.is_parent && !inList.has(r.id) && !complete(r.id) && r.date >= keepFrom) parents.push({ activityId: r.id }); });
  const kids = [], kidsN = {}; let offen = 0;
  for (const p of parents) {
    const pid = String(p.activityId);
    if (Date.now() > deadline) { offen++; continue; } // Rest beim nächsten Abruf
    const d = await get(`/activity-service/activity/${pid}`);
    if (!d) { offen++; continue; }
    const md = d.metadataDTO || {}, ids = md.childIds || [], types = md.childActivityTypes || [], have = stored[pid] || new Set();
    let got = 0;
    await pool(ids.map((cid, i) => async () => {
      if (have.has(String(cid))) { got++; return; }
      if (Date.now() > deadline) return;
      const c = await get(`/activity-service/activity/${cid}`);
      if (c) { got++; kids.push({ parentId: pid, childId: cid, childType: types[i], activityName: c.activityName, locationName: c.locationName, summaryDTO: c.summaryDTO }); }
    }), 3);
    kidsN[pid] = ids.length;
    if (got < ids.length) offen++;
  }

  // Zusammenführen
  const einheiten = new Map(prev.garmin_einheiten.map((r) => [r.id, r]));
  if (listOk && acts.length && oldest.slice(0, 10) <= listFrom) { // in Garmin gelöschte Einheiten entfernen
    const ids = new Set(acts.map((a) => String(a.activityId)));
    prev.garmin_einheiten.forEach((r) => { if (r.date >= listFrom && !ids.has(r.parent_id || r.id)) einheiten.delete(r.id); });
  }
  acts.forEach((a) => {
    const r = activityRow(a);
    if (r.is_parent) r.kinder_n = kidsN[r.id] != null ? kidsN[r.id] : (prevById.get(r.id) || {}).kinder_n ?? null;
    einheiten.set(r.id, r);
  });
  Object.keys(kidsN).forEach((pid) => { const r = einheiten.get(pid); if (r) einheiten.set(pid, Object.assign({}, r, { kinder_n: kidsN[pid] })); });
  kids.forEach((c) => { const r = childRow(c); einheiten.set(r.id, r); });
  const ernaehrung = new Map(prev.garmin_ernaehrung.map((r) => [r.date, r]));
  Object.keys(nut).forEach((d) => { if (nut[d] === undefined) return; const r = nutritionRow(d, nut[d]); if (r) ernaehrung.set(d, r); else ernaehrung.delete(d); });

  const keep = (rows) => rows.filter((r) => (r.date || '') >= keepFrom).sort((a, b) => ((a.start || a.date) < (b.start || b.date) ? -1 : 1));
  const out = { garmin_tage: keep([...tage.values()]), garmin_einheiten: keep([...einheiten.values()]), garmin_gewicht: keep([...gewicht.values()]), garmin_ernaehrung: keep([...ernaehrung.values()]) };
  for (const k of Object.keys(out)) await db.set('data:' + k, out[k]);
  try { // Version 65: Wetter zu Einheiten, die es nicht mehr gibt (in Garmin gelöscht oder älter als die Aufbewahrung), geht mit
    const wx = await db.hgetall('wetter'), da = new Set(out.garmin_einheiten.map((e) => String(e.id)));
    for (const id of Object.keys(wx || {})) if (!da.has(id)) await db.hdel('wetter', id);
  } catch (e) { /* Aufräumen ist Beiwerk */ }
  let hfz = null;
  if (Array.isArray(zones) && zones.length) {
    hfz = zones.map((x) => ({ sport: x.sport, methode: x.trainingMethod, lthr: x.lactateThresholdHeartRateUsed, hf_max: x.maxHeartRateUsed, z1: x.zone1Floor, z2: x.zone2Floor, z3: x.zone3Floor, z4: x.zone4Floor, z5: x.zone5Floor }));
    await db.set('data:garmin_hf_zonen', hfz);
  }
  try { // Version 69: Gerätenamen höchstens einmal am Tag – ein Fehler hier stört den Abruf nicht und zählt nicht als Lücke
    const zuletzt = +(await db.get('geraete:at')) || 0;
    if (Date.now() - zuletzt > 20 * 3600e3 && Date.now() < deadline - 20e3) {
      const vorF = JSON.stringify(g.STATS.fehler), G = await get('/device-service/deviceregistration/devices');
      Object.keys(g.STATS.fehler).forEach((k) => { delete g.STATS.fehler[k]; }); Object.assign(g.STATS.fehler, JSON.parse(vorF));
      const liste = G ? geraeteListe(G) : null;
      if (liste) await db.set('data:garmin_geraete', liste);
      if (G !== undefined) await db.set('geraete:at', Date.now());
    }
  } catch (e) { /* Gerätenamen sind Beiwerk */ }
  if (Date.now() < deadline - 10e3) await vo2Holen({ db, get, STATS: g.STATS, to, tage: 28 }); // Version 71
  // Einheiten-Check: Sekundendaten neuer Rad- und Laufeinheiten auswerten, solange das Zeitbudget reicht
  const { analysiert, kandidaten } = await einheitenCheck({ db, get, out, hfz, to, keepFrom, deadline, max: 40 });
  const last = out.garmin_tage[out.garmin_tage.length - 1], heute = recent.days[to];
  const stand = {
    at: new Date().toISOString(), ganz_at: new Date().toISOString(), voll: neu, sekunden: Math.round((Date.now() - t0) / 1000), tage: out.garmin_tage.length, einheiten: out.garmin_einheiten.length, bis: last ? last.date : null,
    schlaf_heute: !!(heute && heute.sleep_s) || !!(prevStand.schlaf_heute && prevStand.bis === to), import_ab: importAb, import_fertig: importAb <= target, luecken: fehler, offen, analysiert, analyse_offen: kandidaten - analysiert,
    abrufe: g.STATS.abrufe, wiederholt: g.STATS.wiederholt, http_fehler: g.STATS.fehler, zeitueber: g.STATS.zeitueber || 0, phasen_s: [tTage - t0, tListe - tTage, Date.now() - tListe].map((x) => Math.round(x / 1000)),
    bereit_in_s: g.bereitIn(),
  };
  await db.set('data:stand', stand);
  return stand;
}

// Einheiten-Check: Sekundendaten neuer Rad- und Laufeinheiten auswerten, solange das Zeitbudget reicht
async function einheitenCheck({ db, get, out, hfz, to, keepFrom, deadline, max }) {
  const profil = profilFuer({ garmin_gewicht: out.garmin_gewicht, garmin_einheiten: out.garmin_einheiten, garmin_hf_zonen: hfz || (await db.get('data:garmin_hf_zonen')) || [] }, await db.get('profil')), pk = profilKey(profil);
  const fertig = await db.hgetall('analyse'), seit = addDays(to, -200); // Version 71: 200 statt 120 Tage – so weit reicht „Entwicklung“ zurück
  for (const [id, x] of Object.entries(fertig)) if (x && x.date && x.date < keepFrom) { await db.hdel('analyse', id); await db.hdel('serie', id); } // gleiche Frist wie die Garmin-Daten
  // Version 71: auch Schwimmen im Becken (ab 5 Minuten) – und noch einmal, wenn die Originaldatei beim ersten Mal nicht kam (höchstens dreimal)
  const nochmal = (x, e) => x.fit === 0 && (x.ft || 0) < 3 && e.date >= addDays(to, -14);
  const kandidaten = out.garmin_einheiten.filter((e) => !e.is_parent && ((SPORT[e.type] && (+e.moving_s || +e.dur_s) >= 900) || (BECKEN[e.type] && (+e.dur_s || +e.moving_s) >= 300)) && e.date >= seit && !(fertig[e.id] && fertig[e.id].v === AV && fertig[e.id].pk === pk && !nochmal(fertig[e.id], e))).sort((x, y) => (x.start < y.start ? 1 : -1));
  let analysiert = 0;
  for (const e of kandidaten) {
    if (Date.now() > deadline || analysiert >= max) break;
    const r = await eineAuswerten({ db, get, e, profil, pk, vor: fertig[e.id] });
    if (r === undefined) break;
    analysiert++;
  }
  return { analysiert, kandidaten: kandidaten.length };
}
// Eine Einheit holen, auswerten und ablegen → undefined (Garmin antwortet nicht), null (kein Verlauf) oder { analyse, serie }
async function eineAuswerten({ db, get, e, profil, pk, vor }) {
  const becken = !!BECKEN[e.type], det = becken ? null : await get(`/activity-service/activity/${e.id}/details?maxChartSize=3600&maxPolylineSize=0`);
  if (det === undefined) return undefined;
  const akt = becken || (det && SPORT[e.type]) ? await get(`/activity-service/activity/${e.id}`) : null; // Version 62: Zusammenfassung des Workouts, Anstrengung, Erholungspuls · Version 65: auch fürs Rad
  // Version 71: die Originaldatei – beim Schwimmen nötig, sonst ab zwei Runden. Gibt Garmin sie nicht heraus, geht es ohne sie weiter.
  let fit = null, stand = 2; if (becken || (det && !(e.lc < 2))) { const D = await fitHolen({ db, get, id: e.id, puls: becken }); fit = D.fit; stand = D.stand; }
  let r = null; try { r = becken ? analysiereBecken(e, profil, akt || null, fit) : det ? analysiere(e, det, profil, akt || null, fit) : null; } catch (x) { r = null; }
  const zeile = r ? r.analyse : { id: e.id, v: AV, pk, date: e.date, leer: true };
  zeile.fit = stand; if (stand === 0) zeile.ft = ((vor && vor.v === AV && vor.ft) || 0) + 1;
  await db.hset('analyse', e.id, zeile);
  if (r) await db.hset('serie', e.id, r.serie);
  return r;
}
/* Die Originaldatei holen und lesen → { fit, stand: 1 gelesen · 0 kam gerade nicht (später noch einmal) · 2 gibt es nicht }.
   Lehnt Garmin den Abruf grundsätzlich ab (401 oder 403), fragt Dreiklang eine Woche lang nicht mehr danach. */
async function fitHolen({ db, get, id, puls }) {
  try { if (+(await db.get('fit:aus')) > Date.now()) return { fit: null, stand: 2 }; } catch (e) { /* dann eben versuchen */ }
  const b = await get(`/download-service/files/activity/${id}`, true);
  if (b === undefined) return { fit: null, stand: 0 };
  if (b && b.fehlt) { if (b.fehlt === 403 || b.fehlt === 401) { try { await db.set('fit:aus', Date.now() + 7 * DAY); } catch (e) { /* beim nächsten Mal */ } } return { fit: null, stand: 2 }; }
  let fit = null; try { fit = b && b.length ? FIT.lese(b, { puls }) : null; } catch (e) { fit = null; }
  return { fit, stand: fit ? 1 : 2 };
}
/* Version 71: Garmins VO2max je Tag, getrennt für Laufen und Rad. Beim ersten Mal ein Jahr, danach die letzten Wochen –
   ein Fehler hier stört den Abruf nicht und zählt nicht als Lücke. */
function vo2Zeilen(L) {
  const out = []; (Array.isArray(L) ? L : []).forEach((x) => {
    if (!x || typeof x !== 'object') return; const w = (k) => { const y = x[k] || {}, v = num(y.vo2MaxPreciseValue) || num(y.vo2MaxValue); return v > 15 && v < 95 ? rnd(v) : null; };
    const date = [x.generic, x.cycling, x].map((y) => y && y.calendarDate).find((d) => /^\d{4}-\d\d-\d\d$/.test(d || '')), z = { date }; if (!date) return;
    const l = w('generic'), r = w('cycling'); if (l) z.lauf = l; if (r) z.rad = r; if (l || r) out.push(z);
  }); return out;
}
async function vo2Holen({ db, get, STATS, to, tage }) {
  try {
    const alt = (await db.get('data:garmin_vo2')) || [], vorF = JSON.stringify(STATS.fehler), von = addDays(to, -(alt.length ? tage : 364));
    const L = await get(`/metrics-service/metrics/maxmet/daily/${von}/${to}`);
    Object.keys(STATS.fehler).forEach((k) => { delete STATS.fehler[k]; }); Object.assign(STATS.fehler, JSON.parse(vorF));
    const neu = vo2Zeilen(L); if (!neu.length) return;
    const M = new Map(alt.map((x) => [x.date, x])); neu.forEach((x) => M.set(x.date, x)); const ab = addDays(to, -KEEP_DAYS);
    await db.set('data:garmin_vo2', [...M.values()].filter((x) => x.date >= ab).sort((x, y) => (x.date < y.date ? -1 : 1)));
  } catch (e) { /* VO2max ist Beiwerk */ }
}
/* Version 62: eine einzelne Einheit sofort auswerten – wenn du ihre Analyse öffnest und der feine Verlauf noch fehlt
   (ältere Einheiten, oder die Aktualisierung war noch nicht so weit). Zwei Abrufe bei Garmin, wenige Sekunden. */
async function einheitJetzt({ db, schluessel, id }) {
  const E = (await db.get('data:garmin_einheiten')) || [], e = E.find((x) => String(x.id) === String(id));
  if (!e || e.is_parent || !(SPORT[e.type] || BECKEN[e.type])) return { code: 'unbekannt' };
  if (!(await db.lock('lock:einheit:' + e.id, 45))) return { code: 'laeuft' };
  try {
    const g = verbindung(schluessel, db); g.setHard(Date.now() + 40e3); await g.token();
    const profil = profilFuer({ garmin_gewicht: (await db.get('data:garmin_gewicht')) || [], garmin_einheiten: E, garmin_hf_zonen: (await db.get('data:garmin_hf_zonen')) || [] }, await db.get('profil'));
    const r = await eineAuswerten({ db, get: (p, roh) => g.get(p, roh), e, profil, pk: profilKey(profil), vor: await db.hget('analyse', e.id) });
    if (r === undefined) return { code: 'garmin' };
    return r ? { analyse: r.analyse, serie: r.serie } : { code: 'leer' };
  } finally { await db.del('lock:einheit:' + e.id); }
}

/* ---------- Version 47: der kurze Abruf ----------
   „Eben trainiert, gleich in der App“: holt nur gestern und heute (HRV, Schlaf, Tageswerte, Gewicht) und die 30 jüngsten
   Einheiten – 5 Abrufe statt rund 20, dazu die Abschnitte neuer Wettkämpfe und der Einheiten-Check für bis zu drei neue
   Einheiten. Nichts wird gelöscht, Vorhandenes wird ersetzt (dieselbe Kennung = dieselbe Einheit, also nie doppelt).
   Läuft beim Öffnen der App, im Takt, solange sie offen ist, und nach einem abgeschlossenen Workout. */
async function kurzAbruf({ db, schluessel, budgetMs }) {
  const t0 = Date.now(), budget = budgetMs || 22e3, deadline = t0 + budget;
  const prevStand = (await db.get('data:stand')) || {}, tageAlt = (await db.get('data:garmin_tage')) || [];
  if (!tageAlt.length || !prevStand.at || !prevStand.import_fertig) return refresh({ db, schluessel, budgetMs }); // erster Import läuft noch: der normale Weg
  const g = verbindung(schluessel, db), get = (p, roh) => g.get(p, roh);
  g.setHard(t0 + budget + 8e3);
  await g.token();
  const to = today(), von = addDays(to, -1), keepFrom = addDays(to, -KEEP_DAYS);
  const [h, sl, d, w, page] = await Promise.all([
    get(`/hrv-service/hrv/daily/${von}/${to}`), get(`/sleep-service/sleep/dailySleepSummariesByDate?startDate=${von}&endDate=${to}`),
    get(`/usersummary-service/v2/dailysummaries?startDate=${von}&endDate=${to}`), get(`/weight-service/weight/range/${von}/${to}?includeAll=true`),
    get('/activitylist-service/activities/search/activities?start=0&limit=30'),
  ]);
  if ([h, sl, d, page].every((x) => x === undefined)) throw new Error('Garmin antwortet gerade nicht – später noch einmal versuchen.');
  const keep = (rows) => rows.filter((r) => (r.date || '') >= keepFrom).sort((a, b) => ((a.start || a.date) < (b.start || b.date) ? -1 : 1));
  // Tageswerte von gestern und heute ergänzen
  const tage = new Map(tageAlt.map((r) => [r.date, r]));
  const days = dayRows((h && h.hrvSummaries) || [], Array.isArray(sl) ? sl : [], (d && d.data) || []);
  Object.values(days).forEach((r) => { if (r.date >= von && r.date <= to) tage.set(r.date, Object.assign({}, tage.get(r.date) || {}, r)); });
  const out = { garmin_tage: keep([...tage.values()]) };
  await db.set('data:garmin_tage', out.garmin_tage);
  out.garmin_gewicht = (await db.get('data:garmin_gewicht')) || [];
  if (w !== undefined) {
    const gw = new Map(out.garmin_gewicht.map((r) => [r.date, r])); let anders = false;
    ((w && w.dailyWeightSummaries) || []).map(weightRow).filter(Boolean).forEach((r) => { if (JSON.stringify(gw.get(r.date)) !== JSON.stringify(r)) { gw.set(r.date, r); anders = true; } });
    if (anders) { out.garmin_gewicht = keep([...gw.values()]); await db.set('data:garmin_gewicht', out.garmin_gewicht); }
  }
  // Einheiten: Neues und Geändertes aus der Liste; Abschnitte (Multisport) der letzten zwei Tage gleich mit
  const einhAlt = (await db.get('data:garmin_einheiten')) || [], einheiten = new Map(einhAlt.map((r) => [r.id, r]));
  let neuN = 0, offen = 0;
  if (Array.isArray(page)) {
    const stored = {}; einhAlt.forEach((r) => { if (r.parent_id) (stored[r.parent_id] = stored[r.parent_id] || new Set()).add(r.id); });
    for (const a of page) {
      const r = activityRow(a); if (!r.id || !r.date || r.date < keepFrom) continue;
      const alt = einheiten.get(r.id); if (!alt) neuN++;
      if (r.is_parent) r.kinder_n = alt && alt.kinder_n != null ? alt.kinder_n : null;
      einheiten.set(r.id, r);
      const fertig = r.is_parent && r.kinder_n != null && (stored[r.id] ? stored[r.id].size : 0) >= r.kinder_n;
      if (!r.is_parent || fertig || r.date < von || Date.now() > deadline) { if (r.is_parent && !fertig && r.date >= von) offen++; continue; }
      const det = await get(`/activity-service/activity/${r.id}`);
      if (!det) { offen++; continue; }
      const md = det.metadataDTO || {}, ids = md.childIds || [], types = md.childActivityTypes || [], have = stored[r.id] || new Set();
      let got = 0;
      await pool(ids.map((cid, i) => async () => {
        if (have.has(String(cid))) { got++; return; }
        if (Date.now() > deadline) return;
        const c = await get(`/activity-service/activity/${cid}`);
        if (c) { got++; const k = childRow({ parentId: r.id, childId: cid, childType: types[i], activityName: c.activityName, summaryDTO: c.summaryDTO }); einheiten.set(k.id, k); }
      }), 3);
      einheiten.set(r.id, Object.assign({}, r, { kinder_n: ids.length }));
      if (got < ids.length) offen++;
    }
  }
  out.garmin_einheiten = keep([...einheiten.values()]);
  if (Array.isArray(page)) await db.set('data:garmin_einheiten', out.garmin_einheiten);
  let analysiert = 0, kandidaten = 0;
  if (neuN && Date.now() < deadline) ({ analysiert, kandidaten } = await einheitenCheck({ db, get, out, hfz: null, to, keepFrom, deadline, max: 3 }));
  if (neuN && Date.now() < deadline) await vo2Holen({ db, get, STATS: g.STATS, to, tage: 6 }); // Version 71: die VO2max nach der Einheit
  const last = out.garmin_tage[out.garmin_tage.length - 1], heute = days[to], jetzt = new Date().toISOString();
  const stand = Object.assign({}, prevStand, {
    at: jetzt, ganz_at: prevStand.ganz_at || prevStand.at, kurz: true, sekunden: Math.round((Date.now() - t0) / 1000), tage: out.garmin_tage.length, einheiten: out.garmin_einheiten.length, bis: last ? last.date : null,
    schlaf_heute: !!(heute && heute.sleep_s) || !!(prevStand.schlaf_heute && prevStand.bis === to), neu: neuN, offen: Math.max(prevStand.offen || 0, offen), analysiert, analyse_offen: Math.max(0, kandidaten - analysiert),
    abrufe: g.STATS.abrufe, wiederholt: g.STATS.wiederholt, http_fehler: g.STATS.fehler, zeitueber: g.STATS.zeitueber || 0, bereit_in_s: g.bereitIn(),
  });
  await db.set('data:stand', stand);
  return stand;
}

// Neuen Schlüssel prüfen: Garmin muss ein Token dafür ausgeben
async function pruefeSchluessel(schluessel) { await holeToken(schluessel); return true; }

module.exports = { geraeteListe, refresh, kurzAbruf, pruefeSchluessel, today, dayRows, FELD, einheitJetzt, activityRow, vo2Zeilen, eineAuswerten, einheitenCheck }; // Version 58: dayRows und FELD für die Tests
