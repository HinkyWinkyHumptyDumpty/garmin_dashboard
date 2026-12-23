// Web-Push ohne Zusatzpakete: Anmeldung des Servers per VAPID (RFC 8292) und verschlüsselte Nachricht
// (RFC 8291, Inhaltskodierung aes128gcm nach RFC 8188). Geht an Apple (iPhone ab iOS 16.4, als App vom
// Home-Bildschirm), Google, Mozilla und Microsoft.
const crypto = require('crypto');
const store = require('./store');
const { laden } = require('./daten');
const { rechne } = require('./rechnen');
const AM = require('../public/alltag-motor.js'); // Wochenbilanz und Material – dieselbe Rechnung wie in der App

const TZ = process.env.TF_TIMEZONE || 'Europe/Berlin';
const DIENSTE = [/(^|\.)push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
const b64u = (b) => Buffer.from(b).toString('base64url');
const vonB64u = (s) => Buffer.from(String(s || ''), 'base64url');
const idVon = (endpoint) => crypto.createHash('sha256').update(String(endpoint)).digest('base64url').slice(0, 22);

// Nur bekannte Push-Dienste anschreiben (sonst könnte ein Abo den Server beliebige Adressen aufrufen lassen)
function erlaubt(endpoint) {
  try {
    const u = new URL(endpoint);
    if (process.env.TF_PUSH_TEST === '1' && u.protocol === 'http:' && u.hostname === '127.0.0.1') return true; // nur lokaler Test
    return u.protocol === 'https:' && DIENSTE.some((d) => d.test(u.hostname));
  } catch (e) { return false; }
}

// Schlüsselpaar des Servers: beim ersten Gebrauch erzeugt und in Redis abgelegt
async function schluessel() {
  const k = await store.get('push:vapid');
  if (k && k.pub && k.jwk) return k;
  const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwk = privateKey.export({ format: 'jwk' });
  const neu = { pub: b64u(Buffer.concat([Buffer.from([4]), vonB64u(jwk.x), vonB64u(jwk.y)])), jwk };
  if (await store.setnx('push:vapid', neu)) return neu;
  return store.get('push:vapid'); // ein gleichzeitiger Aufruf war schneller
}

function jwt(aud, sub, jwk) {
  const kopf = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const inhalt = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub }));
  const sig = crypto.sign('sha256', Buffer.from(kopf + '.' + inhalt), { key: crypto.createPrivateKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' });
  return kopf + '.' + inhalt + '.' + b64u(sig);
}

// RFC 8291: ECDH mit dem Geräteschlüssel, HKDF mit dem Auth-Geheimnis, AES-128-GCM, ein Datensatz (Trennbyte 0x02)
function verschluesseln(p256dh, auth, klartext, test) {
  const ua = vonB64u(p256dh), geheim = vonB64u(auth);
  if (ua.length !== 65 || ua[0] !== 4 || geheim.length < 16) throw new Error('Ungültige Schlüssel im Abo.');
  const ecdh = crypto.createECDH('prime256v1');
  if (test && test.asPrivate) ecdh.setPrivateKey(test.asPrivate); else ecdh.generateKeys();
  const asPub = ecdh.getPublicKey(), gemeinsam = ecdh.computeSecret(ua);
  const salt = test && test.salt ? test.salt : crypto.randomBytes(16);
  const hkdf = (ikm, s, info, n) => Buffer.from(crypto.hkdfSync('sha256', ikm, s, info, n));
  const ikm = hkdf(gemeinsam, geheim, Buffer.concat([Buffer.from('WebPush: info\0', 'latin1'), ua, asPub]), 32);
  const cek = hkdf(ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0', 'latin1'), 16);
  const nonce = hkdf(ikm, salt, Buffer.from('Content-Encoding: nonce\0', 'latin1'), 12);
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const daten = Buffer.concat([c.update(Buffer.concat([Buffer.from(klartext), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const kopf = Buffer.alloc(21);
  salt.copy(kopf, 0); kopf.writeUInt32BE(4096, 16); kopf[20] = asPub.length;
  return Buffer.concat([kopf, asPub, daten]);
}

// Topic (RFC 8030): höchstens 32 Zeichen aus dem URL-sicheren Base64-Alphabet. Apples Push-Dienst lehnt Werte ab,
// die sich nicht als Base64 lesen lassen („BadWebPushTopic“, z. B. 9 Zeichen) – deshalb auf ein Vielfaches von 4 auffüllen.
// Je Art eine eigene Topic, damit etwa die Material-Erinnerung nicht den noch nicht zugestellten Morgen-Push ersetzt.
function thema(tag) {
  const s = ('tf' + String(tag || 'push')).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32);
  return s.length % 4 ? (s + '000').slice(0, s.length + 4 - (s.length % 4)) : s;
}

async function senden(abo, nachricht, opt) {
  opt = opt || {};
  if (!abo || !erlaubt(abo.endpoint) || !abo.keys) throw new Error('Unbekannter Push-Dienst.');
  const k = await schluessel();
  const kontakt = (await store.get('push:kontakt')) || 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || 'localhost');
  const body = verschluesseln(abo.keys.p256dh, abo.keys.auth, JSON.stringify(nachricht));
  const r = await fetch(abo.endpoint, {
    method: 'POST', body,
    headers: { TTL: String(opt.ttl || 8 * 3600), Urgency: opt.urgency || 'normal', Topic: thema(opt.topic || (nachricht && nachricht.tag)), 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', Authorization: 'vapid t=' + jwt(new URL(abo.endpoint).origin, kontakt, k.jwk) + ', k=' + k.pub },
  });
  const text = r.ok ? '' : (await r.text().catch(() => '')).slice(0, 300);
  return { status: r.status, ok: r.status >= 200 && r.status < 300, text };
}

// Inhalt: dieselbe Berechnung wie die Vorschau in der App (public/calcs.js → morgen_push), für einen Nutzer
async function nachricht(db) {
  const d = await laden(db);
  if (!d.stand) return null;
  const m = rechne(d.datasets, ['morgen_push']).morgen_push[0];
  if (!m) return null;
  const heute = ortszeit(new Date()).datum;
  const zusatz = pauseZeile((d.rechner || {}).pause, heute); // Version 10: im Pause-Modus kein Trainingsdruck
  const renn = rennZeile((d.datasets || {}).wettkaempfe, heute); // Version 45: eine Woche, zwei Tage und einen Tag vor dem Rennen
  const plan = zusatz ? null : planSatz(d.rechner, heute, m); // Version 68: mit Plan die Einheit des Tages – wie „Dein Training heute“
  return { title: renn ? renn.titel : m.titel, body: [renn && renn.text, zusatz, plan ? plan + ' ' + (m.werte || '').trim() + (m.rest || '') : m.text].filter(Boolean).join(' '), url: m.url, tag: 'morgen' }; // mit Plan zuerst die Einheit – das, was du heute tust
}
// Version 68: Was die App für heute abgelegt hat (rechner.morgen, plan.js → morgenTag) mit dem Tune des Morgens zu einem Satz
function planSatz(r, heute, m) {
  const M = r && r.morgen, e = M && M.v === 1 && M.tage && typeof M.tage === 'object' && !Array.isArray(M.tage) ? M.tage[heute] : null;
  if (!e || typeof e !== 'object') return null;
  try { return AM.morgenTraining(e, m ? { ampel: m.ampel, score: m.score, aktuell: !!m.aktuell } : null); } catch (x) { return null; }
}
// Ankündigung vor einem eingetragenen Rennen: 7, 2 und 1 Tag vorher – im Morgen-Push vorneweg
function rennZeile(W, heute) {
  if (!Array.isArray(W) || !/^\d{4}-\d\d-\d\d$/.test(heute || '')) return null;
  const tage = (d) => Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(heute + 'T12:00:00Z')) / 864e5);
  const r = W.filter((w) => w && /^\d{4}-\d\d-\d\d$/.test(w.datum || '') && [7, 2, 1].includes(tage(w.datum))).sort((a, b) => (a.datum < b.datum ? -1 : 1))[0];
  if (!r) return null;
  const n = tage(r.datum), C = r.prio === 'C', name = String(r.name || 'Rennen').slice(0, 60);
  return { tage: n, titel: (n === 7 ? 'In einer Woche: ' : n === 2 ? 'Übermorgen: ' : 'Morgen: ') + name,
    text: n === 7 ? (C ? 'Trainingsrennen – die Woche läuft normal.' : 'Das Tapering beginnt: weniger Umfang, die Intensität bleibt – nur kürzer.')
      : n === 2 ? (C ? 'Morgen nichts Hartes.' : 'Heute kurz und locker, Kohlenhydrate auffüllen, früh schlafen.')
      : (C ? 'Heute nichts Hartes, Tasche packen.' : 'Heute 20–30 Minuten locker mit Antritten, Tasche packen, Wecker stellen.') };
}
// Pause-Modus (rechner.pause): eine Zeile vorneweg – krank, angeschlagen, Auszeit oder Wiedereinstieg
function pauseZeile(p, heute) {
  if (!p || typeof p !== 'object' || !/^\d{4}-\d\d-\d\d$/.test(p.seit || '') || !['krank', 'angeschlagen', 'auszeit'].includes(p.art)) return '';
  if (p.gesund != null && !/^\d{4}-\d\d-\d\d$/.test(p.gesund)) return '';
  const r = AM.rueckkehr(p, heute);
  if (!r || r.phase === 'fertig') return '';
  if (r.phase === 'rueckkehr') return 'Wiedereinstieg Stufe ' + (r.stufe + 1) + ' von ' + r.von + ': heute höchstens ' + r.max + ' Minuten, locker.';
  if (p.art === 'auszeit') return 'Pause-Modus: kein Trainingsdruck, deine Serie ist geschützt.';
  return p.art === 'krank' ? 'Pause-Modus: heute kein Training – gute Besserung.' : 'Pause-Modus: höchstens 20–30 Minuten ganz locker, wenn du dich gut fühlst.';
}

// An alle Geräte eines Nutzers
async function anAlle(db, m) {
  const abos = await db.hgetall('push:abos'), out = { gesendet: 0, fehler: 0, entfernt: 0 };
  for (const [id, abo] of Object.entries(abos)) {
    try {
      const r = await senden(abo, m);
      if (r.ok) out.gesendet++;
      else { out.fehler++; console.error('Push abgelehnt', r.status, r.text); }
      if (r.status === 404 || r.status === 410) { await db.hdel('push:abos', id); out.entfernt++; } // Abo gibt es nicht mehr
    } catch (e) { out.fehler++; console.error('Push', e.message); }
  }
  return out;
}

// Vom Cron nach dem Garmin-Abruf eines Nutzers: einmal am Tag, morgens – sobald die Nacht da ist, spätestens ab 9 Uhr
async function morgen(db, stand) {
  if (!Object.keys(await db.hgetall('push:abos')).length) return { grund: 'kein Gerät angemeldet' };
  const jetzt = new Date(), stunde = +new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).formatToParts(jetzt).find((t) => t.type === 'hour').value;
  if (stunde < 6 || stunde >= 12) return { grund: 'nicht morgens' };
  if (!(stand && stand.schlaf_heute) && stunde < 9) return { grund: 'Nacht noch nicht synchronisiert' };
  const sperre = 'push:morgen:' + new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(jetzt);
  if (!(await db.lock(sperre, 36 * 3600))) return { grund: 'heute schon gesendet' };
  const m = await nachricht(db);
  if (!m) { await db.del(sperre); return { grund: 'noch keine Daten' }; }
  const r = await anAlle(db, m);
  if (!r.gesendet) await db.del(sperre); // nichts angekommen → beim nächsten Abruf noch einmal
  return r;
}

// Ortszeit: Datum, Wochentag (0 = Sonntag) und Stunde
function ortszeit(jetzt) {
  const t = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(jetzt).map((x) => [x.type, x.value]));
  return { datum: t.year + '-' + t.month + '-' + t.day, stunde: +t.hour, sonntag: t.weekday === 'Sun' };
}

// Sonntagabend: Wochenrückblick – einmal pro Woche, auch ohne Garmin
async function woche(db, jetzt) {
  if (!Object.keys(await db.hgetall('push:abos')).length) return { grund: 'kein Gerät angemeldet' };
  const o = ortszeit(jetzt || new Date());
  if (!o.sonntag || o.stunde < 17 || o.stunde >= 23) return { grund: 'nicht Sonntagabend' };
  const sperre = 'push:woche:' + o.datum;
  if (!(await db.lock(sperre, 36 * 3600))) return { grund: 'diese Woche schon gesendet' };
  const d = await laden(db), r = d.rechner || {}, ds = d.datasets;
  const b = AM.wochenBilanz({ montag: AM.montag(o.datum), bis: o.datum, einheiten: ds.garmin_einheiten, tage: ds.garmin_tage, checkins: ds.checkins, tagebuch: ds.tagebuch, gym: (r.gym && r.gym.log) || [], flow: (r.flow && r.flow.log) || [] });
  const m = AM.wochenText(b);
  if (!m) { await db.del(sperre); return { grund: 'keine Daten diese Woche' }; }
  const out = await anAlle(db, { title: m.titel, body: m.text, url: m.url, tag: 'woche' });
  if (!out.gesendet) await db.del(sperre);
  return out;
}

// Material: Kette wachsen oder Laufschuh am Ende – je Zyklus genau einmal, tagsüber.
// Version 67: Material hat keine Seite mehr – refresh.js ruft das nicht mehr auf (die Tests prüfen die Regel weiter).
async function material(db, jetzt) {
  if (!Object.keys(await db.hgetall('push:abos')).length) return { grund: 'kein Gerät angemeldet' };
  const o = ortszeit(jetzt || new Date());
  if (o.stunde < 7 || o.stunde >= 22) return { grund: 'nachts nicht' };
  const d = await laden(db), mat = (d.rechner || {}).material;
  if (!mat || !Array.isArray(mat.items) || !mat.items.length) return { grund: 'kein Material eingetragen' };
  const st = AM.materialStand({ material: mat, einheiten: d.datasets.garmin_einheiten, heute: o.datum });
  const out = { gesendet: 0, faellig: 0 };
  for (const it of st.items.filter((x) => x.faellig && !x.aus)) {
    out.faellig++;
    const sperre = 'push:mat:' + it.id + ':' + (it.art === 'rad' ? it.wachs || it.seit || 'start' : 'ende');
    if (!(await db.lock(sperre, 400 * 86400))) continue;
    const km = (x) => Math.round(+x || 0).toLocaleString('de-DE');
    const m = it.art === 'rad'
      ? { title: 'Kette wachsen', body: it.name + ': ' + km(it.kmWachs) + ' km seit dem letzten Wachsen – dein Intervall sind ' + km(it.zielKm) + ' km.', url: '/#training/material', tag: 'material' }
      : { title: 'Laufschuh am Ende', body: it.name + ': ' + km(it.km) + ' von ' + km(it.zielKm) + ' km – Zeit, ein neues Paar einzulaufen.', url: '/#training/material', tag: 'material' };
    const r = await anAlle(db, m);
    if (r.gesendet) out.gesendet++; else await db.del(sperre);
  }
  return out;
}

/* Version 68: „Wie lief’s?“ – kurz nach einer Einheit (Rad, Laufen, Schwimmen ab 20 Minuten), die noch keinen Check hat.
   Je Einheit einmal, höchstens drei am Tag, 7–22 Uhr, nur für Einheiten von heute, die vor höchstens sechs Stunden zu Ende
   waren. Wer den Check schon in der App gemacht oder übersprungen hat, bekommt nichts. Ausschalten unter Profil →
   Mitteilungen (rechner.push_nachher = false). Ein Tipp öffnet den Check direkt (?check=<Einheit>). */
const NACHHER_SPORT = (t) => { const s = String(t || '').toLowerCase(); return /swim/.test(s) ? 'swim' : /cycling|biking|bike|_ride|bmx/.test(s) ? 'bike' : /run/.test(s) ? 'run' : null; }; // wie sportVon in daten.js
function nachherEnde(e, jetzt) { // Minuten seit dem Ende der Einheit – mit dem Zeitzonen-Abstand der Uhr, sonst in der Ortszeit des Servers
  const st = String(e.start || '').slice(0, 16).replace(' ', 'T'), dauer = (+e.elapsed_s || +e.dur_s || 0) * 1000, start = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(st) ? Date.parse(st + ':00Z') : NaN;
  if (!isFinite(start) || !dauer) return null;
  if (e.tz_min != null && isFinite(+e.tz_min)) return (jetzt.getTime() - (start - +e.tz_min * 60e3 + dauer)) / 60e3;
  const t = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(jetzt).map((x) => [x.type, x.value]));
  return (Date.parse(t.year + '-' + t.month + '-' + t.day + 'T' + t.hour + ':' + t.minute + ':00Z') - (start + dauer)) / 60e3;
}
/* Version 71: War es eine Intervall-Einheit und ist sie schon ausgewertet, steht das Ergebnis in der Mitteilung („5 × 1 km im Schnitt 4:06 /km“). */
function ivText(d, e) {
  const swim = NACHHER_SPORT(e.type) === 'swim', L = (d.datasets || {})[swim ? 'analysen_schwimm' : 'analysen'] || [], C = L.find((x) => x && String(x.id) === String(e.id)), z = C && C.iv && Array.isArray(C.iv.s) ? C.iv.s[0] : null; if (!z || !z.t || !(z.w > 0) || z.n * z.s < 300) return null; // ein paar Steigerungen am Ende sind keine Intervall-Einheit
  const w = C.sport === 'rad' ? Math.round(z.w) + ' W' : Math.floor(Math.round(z.w) / 60) + ':' + String(Math.round(z.w) % 60).padStart(2, '0') + (swim ? ' /100 m' : ' /km');
  let name = String(z.t).replace(/\u200b/g, ''); if (name.length > 48) name = name.slice(0, 48).replace(/–[^–]*$/, '') + ' …'; // lange Pyramiden sauber kürzen, nicht mitten in einer Zahl
  return name + (z.n > 1 ? ' im Schnitt mit ' : ' mit ') + w + '. Die Auswertung ist da – sag noch kurz, wie hart es war und ob etwas wehtut.';
}
function nachherText(e, iv) {
  if (iv) return iv;
  const sp = NACHHER_SPORT(e.type), s = +e.moving_s || +e.dur_s || 0, min = Math.round(s / 60), km = +e.dist_m > 0 ? +e.dist_m / 1000 : 0;
  const name = String(e.name || '').replace(/\s+/g, ' ').trim().slice(0, 40) || { run: 'Lauf', bike: 'Radfahrt', swim: 'Schwimmen' }[sp];
  const dauer = min >= 60 ? Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0') + ' h' : min + ' min';
  const strecke = km > 0 ? (sp === 'swim' ? Math.round(km * 1000).toLocaleString('de-DE') + ' m' : km.toFixed(1).replace('.', ',') + ' km') : null;
  const kh = (sp === 'bike' && min >= 90) || (sp === 'run' && min >= 75); // wie im Check: Kohlenhydrate erst bei langen Einheiten
  return [name, dauer, strecke].filter(Boolean).join(' · ') + ' – ' + (kh ? 'drei Antworten, 15 Sekunden: wie hart, wie viele Kohlenhydrate, ob etwas wehtut.' : 'zwei Antworten, 10 Sekunden: wie hart und ob etwas wehtut.');
}
async function nachher(db, jetzt) {
  if (!Object.keys(await db.hgetall('push:abos')).length) return { grund: 'kein Gerät angemeldet' };
  const now = jetzt || new Date(), o = ortszeit(now);
  if (o.stunde < 7 || o.stunde >= 22) return { grund: 'nicht tagsüber' };
  const d = await laden(db), r = d.rechner || {};
  if (r.push_nachher === false) return { grund: 'ausgeschaltet' };
  const N = r.nachher && typeof r.nachher === 'object' ? r.nachher : {};
  const L = ((d.datasets || {}).garmin_einheiten || [])
    .filter((e) => e && !e.is_parent && e.id && e.date === o.datum && !N[String(e.id)] && NACHHER_SPORT(e.type) && (+e.moving_s || +e.dur_s) >= 1200)
    .map((e) => ({ e, vor: nachherEnde(e, now) })).filter((x) => x.vor != null && x.vor >= 0 && x.vor <= 360).sort((a, b) => a.vor - b.vor);
  const zaehler = 'push:nachher:tag:' + o.datum;
  if (L.length && (+(await db.get(zaehler)) || 0) >= 3) return { grund: 'heute schon dreimal gefragt' };
  for (const { e: x } of L) { // die jüngste Einheit, zu der noch nicht gefragt wurde – je Abruf höchstens eine Mitteilung
    const sperre = 'push:nachher:' + x.id;
    if (!(await db.lock(sperre, 3 * 86400))) continue;
    const out = await anAlle(db, { title: 'Wie lief’s?', body: nachherText(x, ivText(d, x)), url: '/?check=' + encodeURIComponent(String(x.id)) + '#heute', tag: 'nachher' });
    if (out.gesendet) await db.incr(zaehler, 36 * 3600); else await db.del(sperre); // nichts angekommen → beim nächsten Abruf noch einmal
    return out;
  }
  return { grund: 'keine neue Einheit ohne Check' };
}

// Version 24: Abend-Erinnerung an den Körper-Check – nur wer sie eingeschaltet hat (rechner.push_abend), einmal pro Abend,
// nur wenn heute noch nichts notiert ist („alles gut“ zählt auch)
async function abend(db, jetzt) {
  if (!Object.keys(await db.hgetall('push:abos')).length) return { grund: 'kein Gerät angemeldet' };
  const o = ortszeit(jetzt || new Date());
  if (o.stunde < 19 || o.stunde >= 23) return { grund: 'nicht abends' };
  const d = await laden(db), r = d.rechner || {};
  if (!r.push_abend) return { grund: 'nicht eingeschaltet' };
  const tage = (r.regeneration && r.regeneration.tage) || {};
  if (Array.isArray(tage[o.datum]) && tage[o.datum].length) return { grund: 'heute schon notiert' };
  const sperre = 'push:abend:' + o.datum;
  if (!(await db.lock(sperre, 36 * 3600))) return { grund: 'heute schon gesendet' };
  const E = ((d.datasets || {}).garmin_einheiten || []).filter((e) => e && e.date === o.datum && !e.is_parent && (+e.moving_s || +e.dur_s) >= 300);
  const min = Math.round(E.reduce((x, e) => x + (+e.moving_s || +e.dur_s) / 60, 0));
  const body = min >= 30 ? 'Heute ' + min + ' Minuten trainiert – wie fühlt sich dein Körper an? Stelle antippen oder „alles gut“, 20 Sekunden.' : 'Wie fühlt sich dein Körper an? Stelle antippen oder „alles gut“ – dann kennt dein Plan morgen deine Beine.';
  const out = await anAlle(db, { title: 'Körper-Check', body, url: '/#heute', tag: 'abend' });
  if (!out.gesendet) await db.del(sperre);
  return out;
}

module.exports = { thema, schluessel, senden, nachricht, planSatz, pauseZeile, rennZeile, anAlle, morgen, woche, material, abend, nachher, nachherText, nachherEnde, ortszeit, erlaubt, idVon, verschluesseln, jwt };
