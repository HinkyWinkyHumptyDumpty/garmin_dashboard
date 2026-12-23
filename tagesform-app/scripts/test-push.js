// Prüft den Web-Push ohne echtes Gerät: node scripts/test-push.js
// 1. Verschlüsselung gegen den offiziellen Testvektor aus RFC 8291 (Anhang A)
// 2. Ende-zu-Ende gegen einen lokalen Schein-Push-Dienst: VAPID-Signatur prüfen und Nachricht wie ein Gerät entschlüsseln
// 3. Partner (Version 63) im selben leeren Speicher: wer was sieht, Reaktionen, Trennen, Konto löschen
// 4. Wetter zu Einheiten (Version 65): was der Server annimmt und was ein Coach davon sieht
// 5. Version 68: „Wie lief’s?“ nach einer Einheit, Morgen-Push mit der Einheit aus dem Plan
const crypto = require('crypto');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.TF_PUSH_TEST = '1';
process.env.TF_DEV_STORE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tf-push-')), 'store.json');
delete process.env.KV_REST_API_URL; delete process.env.UPSTASH_REDIS_REST_URL;
const push = require('../lib/push');
const store = require('../lib/store');

const b = (s) => Buffer.from(s, 'base64url');
let fehler = 0;
const pruefe = (name, ok, info) => { console.log((ok ? 'ok   ' : 'FEHLER ') + name + (ok || !info ? '' : ' – ' + info)); if (!ok) fehler++; };

// 1. RFC 8291, Anhang A
{
  const body = push.verschluesseln(
    'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
    'BTBZMqHH6r4Tts7J_aSIgg',
    b('V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24'),
    { asPrivate: b('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'), salt: b('DGv6ra1nlYgDCS1FRnbzlw') },
  );
  const soll = 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN';
  pruefe('RFC 8291 Testvektor', body.toString('base64url') === soll, body.toString('base64url'));
}

// Gegenstück auf dem Gerät: entschlüsseln nach RFC 8291/8188
function entschluesseln(body, uaEcdh, auth) {
  const salt = body.subarray(0, 16), rs = body.readUInt32BE(16), idlen = body[20], asPub = body.subarray(21, 21 + idlen), ct = body.subarray(21 + idlen);
  const ua = uaEcdh.getPublicKey(), secret = uaEcdh.computeSecret(asPub);
  const prkKey = crypto.createHmac('sha256', auth).update(secret).digest();
  const ikm = crypto.createHmac('sha256', prkKey).update(Buffer.concat([Buffer.from('WebPush: info\0', 'latin1'), ua, asPub, Buffer.from([1])])).digest();
  const prk = crypto.createHmac('sha256', salt).update(ikm).digest();
  const cek = crypto.createHmac('sha256', prk).update(Buffer.from('Content-Encoding: aes128gcm\0\x01', 'latin1')).digest().subarray(0, 16);
  const nonce = crypto.createHmac('sha256', prk).update(Buffer.from('Content-Encoding: nonce\0\x01', 'latin1')).digest().subarray(0, 12);
  const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce);
  d.setAuthTag(ct.subarray(ct.length - 16));
  const klar = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
  let i = klar.length - 1; while (i >= 0 && klar[i] === 0) i--;
  if (klar[i] !== 2) throw new Error('Trennbyte fehlt');
  return { rs, text: klar.subarray(0, i).toString('utf8') };
}

// 2. Ende zu Ende
(async () => {
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const auth = crypto.randomBytes(16);
  let empfangen = null;
  const srv = http.createServer((req, res) => {
    const teile = []; req.on('data', (c) => teile.push(c));
    req.on('end', () => { empfangen = { headers: req.headers, url: req.url, body: Buffer.concat(teile) }; res.statusCode = 201; res.end(); });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port, endpoint = 'http://127.0.0.1:' + port + '/wpush/v2/abc';
  await store.set('push:kontakt', 'https://tagesform.example');
  const nachricht = { title: 'Tune 78 · Bereit', body: 'HRV 62 ms · Ruhepuls 48 · Schlaf 7:40 h. Ümläute ✓', url: '/#heute', tag: 'morgen' };
  const r = await push.senden({ endpoint, keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } }, nachricht, { ttl: 600 });
  srv.close();
  pruefe('Push-Dienst nimmt an (201)', r.ok && r.status === 201, JSON.stringify(r));
  const h = empfangen.headers;
  pruefe('Header Content-Encoding aes128gcm', h['content-encoding'] === 'aes128gcm');
  pruefe('Header TTL', h.ttl === '600');
  // Apple lehnt Topics ab, die kein gültiges Base64url sind („BadWebPushTopic“) – Länge ein Vielfaches von 4, höchstens 32 Zeichen
  pruefe('Header Topic gültig (Base64url, Länge ÷ 4, ≤ 32)', /^[A-Za-z0-9_-]{4,32}$/.test(h.topic || '') && h.topic.length % 4 === 0 && h.topic === 'tfmorgen', h.topic);
  pruefe('Topic je Art verschieden und immer gültig', ['woche', 'material', 'test', null, 'a:b/c', 'x'.repeat(60)].map(push.thema).every((t) => /^[A-Za-z0-9_-]{4,32}$/.test(t) && t.length % 4 === 0) && push.thema('woche') !== push.thema('morgen'));
  const m = /^vapid t=([^,]+), k=(.+)$/.exec(h.authorization || '');
  pruefe('Authorization im VAPID-Format', !!m, h.authorization);
  const [kopf, inhalt, sig] = m[1].split('.'), k = b(m[2]);
  const pub = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: k.subarray(1, 33).toString('base64url'), y: k.subarray(33).toString('base64url') }, format: 'jwk' });
  pruefe('VAPID-Signatur gültig', crypto.verify('sha256', Buffer.from(kopf + '.' + inhalt), { key: pub, dsaEncoding: 'ieee-p1363' }, b(sig)));
  const claims = JSON.parse(b(inhalt).toString());
  pruefe('JWT aud = Ursprung des Push-Dienstes', claims.aud === 'http://127.0.0.1:' + port, claims.aud);
  pruefe('JWT sub = Kontakt-Adresse', claims.sub === 'https://tagesform.example', claims.sub);
  pruefe('JWT läuft in ≤ 24 h ab', claims.exp > Date.now() / 1000 && claims.exp <= Date.now() / 1000 + 86400);
  const e = entschluesseln(empfangen.body, ua, auth);
  pruefe('Datensatzgröße 4096', e.rs === 4096);
  pruefe('Gerät entschlüsselt die Nachricht', e.text === JSON.stringify(nachricht), e.text);
  pruefe('Schlüssel bleibt gleich', (await push.schluessel()).pub === m[2]);
  pruefe('Fremde Adressen werden abgelehnt', !push.erlaubt('https://example.com/x') && !push.erlaubt('http://web.push.apple.com/x') && push.erlaubt('https://web.push.apple.com/QH8') && push.erlaubt('https://fcm.googleapis.com/fcm/send/x'));

  // 3. Wochenrückblick am Sonntagabend und Material-Erinnerung (Version 8) – je Zyklus genau einmal
  {
    const post = [];
    const srv2 = http.createServer((req, res) => { const t = []; req.on('data', (c) => t.push(c)); req.on('end', () => { post.push(entschluesseln(Buffer.concat(t), ua, auth).text); res.statusCode = 201; res.end(); }); });
    await new Promise((r) => srv2.listen(0, '127.0.0.1', r));
    const db = store.fuer('testkonto-v8');
    await db.hset('push:abos', 'geraet1', { endpoint: 'http://127.0.0.1:' + srv2.address().port + '/wpush/v8', keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } });
    const tag = (d, h) => new Date(d + 'T' + String(h).padStart(2, '0') + ':30:00+01:00'); // Ortszeit Berlin (Winterzeit)
    await db.set('data:garmin_tage', [{ date: '2026-10-27', steps: 8200, sleep_s: 27000 }, { date: '2026-10-28', steps: 9100, sleep_s: 26000 }]);
    await db.set('data:garmin_einheiten', [
      { id: 1, date: '2026-10-27', start: '2026-10-27 17:00', type: 'road_biking', dur_s: 7200, moving_s: 7000, dist_m: 72000 },
      { id: 2, date: '2026-10-29', start: '2026-10-29 17:00', type: 'road_biking', dur_s: 9000, moving_s: 8800, dist_m: 81500 },
      { id: 3, date: '2026-10-30', start: '2026-10-30 07:00', type: 'running', dur_s: 3000, moving_s: 3000, dist_m: 10200 },
    ]);
    await db.hset('checkin', '2026-10-28', { date: '2026-10-28', schlaf: 4, energie: 4, muskeln: 3, stress: 4, stimmung: 4 });
    let r = await push.woche(db, tag('2026-10-31', 18));
    pruefe('Wochenrückblick nicht am Samstag', r.grund === 'nicht Sonntagabend', JSON.stringify(r));
    r = await push.woche(db, tag('2026-11-01', 16));
    pruefe('Wochenrückblick nicht vor 17 Uhr', r.grund === 'nicht Sonntagabend', JSON.stringify(r));
    r = await push.woche(db, tag('2026-11-01', 18));
    pruefe('Wochenrückblick am Sonntagabend gesendet', r.gesendet === 1, JSON.stringify(r));
    const w = post.length ? JSON.parse(post[post.length - 1]) : {};
    pruefe('Wochenrückblick: Titel, Text und Link', /Woche/.test(w.title || '') && (w.body || '').length > 10 && w.url === '/#heute/woche', JSON.stringify(w));
    r = await push.woche(db, tag('2026-11-01', 20));
    pruefe('Wochenrückblick nur einmal pro Woche', r.grund === 'diese Woche schon gesendet', JSON.stringify(r));
    // Material: 72 + 81,5 km seit dem Wachsen bei 150 km Intervall → fällig
    await db.set('rechner', { material: { items: [{ id: 'r1', art: 'rad', name: 'Zeitfahrrad', wo: 'beides', ziel: 150, km0: 0, seit: '2026-10-01', std: true, wachs: '2026-10-26T20:00' }, { id: 's1', art: 'schuh', name: 'Daily', wo: 'alle', ziel: 700, km0: 100, seit: '2026-10-01', std: true }], zu: {} } });
    r = await push.material(db, tag('2026-10-30', 23));
    pruefe('Material nachts nicht', r.grund === 'nachts nicht', JSON.stringify(r));
    const vorher = post.length;
    r = await push.material(db, tag('2026-10-30', 9));
    pruefe('Kette fällig → eine Mitteilung', r.gesendet === 1 && r.faellig === 1, JSON.stringify(r));
    const mm = JSON.parse(post[post.length - 1] || '{}');
    pruefe('Material: ganze Kilometer im Text', post.length === vorher + 1 && /Zeitfahrrad: 154 km seit dem letzten Wachsen – dein Intervall sind 150 km\./.test(mm.body || ''), mm.body);
    r = await push.material(db, tag('2026-10-30', 15));
    pruefe('Material nur einmal je Zyklus', r.gesendet === 0 && r.faellig === 1, JSON.stringify(r));
    await db.set('rechner', { material: { items: [{ id: 'r1', art: 'rad', name: 'Zeitfahrrad', wo: 'beides', ziel: 150, km0: 0, seit: '2026-10-01', std: true, wachs: '2026-10-30T19:00' }], zu: {} } });
    r = await push.material(db, tag('2026-10-30', 20));
    pruefe('Nach dem Wachsen ist nichts fällig', r.gesendet === 0 && r.faellig === 0, JSON.stringify(r));
    // Version 24: Abend-Erinnerung an den Körper-Check – nur eingeschaltet, nur abends, nur wenn nichts notiert ist, einmal pro Abend
    r = await push.abend(db, tag('2026-10-30', 20));
    pruefe('Abend-Erinnerung aus, solange nicht eingeschaltet', r.grund === 'nicht eingeschaltet', JSON.stringify(r));
    await db.set('rechner', { push_abend: true, regeneration: { tage: { '2026-10-29': [{ r: 'waden', z: 'kater' }] } } });
    r = await push.abend(db, tag('2026-10-30', 15));
    pruefe('Abend-Erinnerung nicht nachmittags', r.grund === 'nicht abends', JSON.stringify(r));
    const vorA = post.length;
    r = await push.abend(db, tag('2026-10-30', 20));
    const ab = JSON.parse(post[post.length - 1] || '{}');
    pruefe('Abend-Erinnerung um 20 Uhr gesendet, mit den Minuten von heute', r.gesendet === 1 && post.length === vorA + 1 && ab.title === 'Körper-Check' && /50 Minuten trainiert/.test(ab.body || '') && ab.url === '/#heute', JSON.stringify(ab));
    r = await push.abend(db, tag('2026-10-30', 21));
    pruefe('Abend-Erinnerung nur einmal pro Abend', r.grund === 'heute schon gesendet', JSON.stringify(r));
    await db.set('rechner', { push_abend: true, regeneration: { tage: { '2026-10-31': [{ r: 'ok' }] } } });
    r = await push.abend(db, tag('2026-10-31', 20));
    pruefe('„Alles gut“ notiert → keine Erinnerung', r.grund === 'heute schon notiert', JSON.stringify(r));
    srv2.close();
  }

  // 3b. Version 68: „Wie lief’s?“ nach einer Einheit und der Morgen-Push mit der Einheit aus dem Plan – alles ausgedacht
  {
    const post = [];
    const srv3 = http.createServer((req, res) => { const t = []; req.on('data', (c) => t.push(c)); req.on('end', () => { post.push(JSON.parse(entschluesseln(Buffer.concat(t), ua, auth).text)); res.statusCode = 201; res.end(); }); });
    await new Promise((r) => srv3.listen(0, '127.0.0.1', r));
    const db = store.fuer('testkonto-v68'), zeit = (d, hm) => new Date(d + 'T' + hm + ':00+01:00'); // Ortszeit Berlin (Winterzeit)
    pruefe('„Wie lief’s?“ ohne Gerät: nichts', (await push.nachher(db, zeit('2026-12-09', '09:00'))).grund === 'kein Gerät angemeldet');
    await db.hset('push:abos', 'geraet1', { endpoint: 'http://127.0.0.1:' + srv3.address().port + '/wpush/v68', keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } });
    await db.set('data:garmin_einheiten', [
      { id: '6801', date: '2026-12-09', start: '2026-12-09T07:00', tz_min: 60, type: 'running', name: 'Morgenlauf', dur_s: 3000, moving_s: 3000, elapsed_s: 3060, dist_m: 10200 },
      { id: '6802', date: '2026-12-09', start: '2026-12-09T06:00', tz_min: 60, type: 'running', name: 'Kurz', dur_s: 900, moving_s: 900, dist_m: 2500 }, // unter 20 Minuten
      { id: '6803', date: '2026-12-09', start: '2026-12-09T06:30', tz_min: 60, type: 'strength_training', name: 'Kraft', dur_s: 2400, moving_s: 1500 }, // Kraft fragt das Gym
      { id: '6804', date: '2026-12-08', start: '2026-12-08T17:00', tz_min: 60, type: 'road_biking', name: 'Gestern', dur_s: 7200, moving_s: 7000, dist_m: 60000 }, // gestern
      { id: '6805', date: '2026-12-09', start: '2026-12-09T05:00', type: 'lap_swimming', name: 'Früh im Becken', dur_s: 2700, moving_s: 2400, dist_m: 2500 }, // ohne Zeitzone der Uhr
    ]);
    let r = await push.nachher(db, zeit('2026-12-09', '06:40'));
    pruefe('„Wie lief’s?“: nicht vor 7 Uhr', r.grund === 'nicht tagsüber', JSON.stringify(r));
    r = await push.nachher(db, zeit('2026-12-09', '22:10'));
    pruefe('„Wie lief’s?“: nicht ab 22 Uhr', r.grund === 'nicht tagsüber', JSON.stringify(r));
    r = await push.nachher(db, zeit('2026-12-09', '08:30'));
    const m1 = post[post.length - 1] || {};
    pruefe('„Wie lief’s?“: die jüngste Einheit ohne Check (Lauf, 50 min, 10,2 km) – ein Tipp öffnet den Check', r.gesendet === 1 && m1.title === 'Wie lief’s?' && m1.body === 'Morgenlauf · 50 min · 10,2 km – zwei Antworten, 10 Sekunden: wie hart und ob etwas wehtut.' && m1.url === '/?check=6801#heute' && m1.tag === 'nachher', JSON.stringify([r, m1]));
    r = await push.nachher(db, zeit('2026-12-09', '08:45'));
    const m2 = post[post.length - 1] || {};
    pruefe('„Wie lief’s?“: je Einheit einmal – danach die nächste (Schwimmen ohne Zeitzone der Uhr, in Ortszeit)', r.gesendet === 1 && m2.url === '/?check=6805#heute' && /^Früh im Becken · 40 min · 2\.500 m – /.test(m2.body || ''), JSON.stringify([r, m2]));
    r = await push.nachher(db, zeit('2026-12-09', '09:00'));
    pruefe('„Wie lief’s?“: Kurzes, Kraft und Gestriges bleiben still', r.grund === 'keine neue Einheit ohne Check', JSON.stringify(r));
    await db.set('rechner', { nachher: { '6901': { d: '2026-12-09', g: 6, s: 0, sp: 'bike', at: '2026-12-09T19:00:00Z' } } });
    await db.set('data:garmin_einheiten', [{ id: '6901', date: '2026-12-09', start: '2026-12-09T16:00', tz_min: 60, type: 'road_biking', name: 'Ausfahrt', dur_s: 9000, moving_s: 8700, elapsed_s: 9300, dist_m: 80000 },
      { id: '6902', date: '2026-12-09', start: '2026-12-09T11:00', tz_min: 60, type: 'road_biking', name: 'Mittags lang', dur_s: 6000, moving_s: 5700, elapsed_s: 6000, dist_m: 52000 }]);
    r = await push.nachher(db, zeit('2026-12-09', '19:30'));
    pruefe('„Wie lief’s?“: schon eingecheckt → nichts; älter als sechs Stunden → nichts', r.grund === 'keine neue Einheit ohne Check', JSON.stringify(r));
    r = await push.nachher(db, zeit('2026-12-09', '13:00'));
    const m3 = post[post.length - 1] || {};
    pruefe('„Wie lief’s?“: lange Radeinheit fragt auch nach Kohlenhydraten', r.gesendet === 1 && /^Mittags lang · 1:35 h · 52,0 km – drei Antworten, 15 Sekunden: wie hart, wie viele Kohlenhydrate, ob etwas wehtut\.$/.test(m3.body || ''), m3.body);
    await db.set('data:garmin_einheiten', [{ id: '6903', date: '2026-12-09', start: '2026-12-09T14:00', tz_min: 60, type: 'running', name: 'Noch einer', dur_s: 1800, moving_s: 1800, dist_m: 5000 }]);
    r = await push.nachher(db, zeit('2026-12-09', '15:00'));
    pruefe('„Wie lief’s?“: höchstens drei am Tag', r.grund === 'heute schon dreimal gefragt', JSON.stringify(r));
    await db.set('rechner', { push_nachher: false });
    r = await push.nachher(db, zeit('2026-12-10', '15:00'));
    pruefe('„Wie lief’s?“: ausgeschaltet → nichts', r.grund === 'ausgeschaltet', JSON.stringify(r));
    pruefe('„Wie lief’s?“: Ende der Einheit in Minuten – mit und ohne Zeitzone der Uhr', Math.round(push.nachherEnde({ start: '2026-12-09T07:00', tz_min: 60, dur_s: 3000, elapsed_s: 3060 }, zeit('2026-12-09', '08:00'))) === 9 && Math.round(push.nachherEnde({ start: '2026-12-09T07:00', dur_s: 3000 }, zeit('2026-12-09', '08:00'))) === 10 && push.nachherEnde({ start: '', dur_s: 3 }, new Date()) === null);
    // Version 71: Ist die Einheit schon ausgewertet, steht das Ergebnis der Intervalle in der Mitteilung
    const db71 = store.fuer('testkonto-v71'); await db71.hset('push:abos', 'geraet1', { endpoint: 'http://127.0.0.1:' + srv3.address().port + '/wpush/v71', keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } });
    const einh = (id, uhr, type, x) => Object.assign({ id, date: '2026-12-09', start: '2026-12-09T' + uhr, tz_min: 60, type, name: 'Einheit ' + id, dur_s: 3600, moving_s: 3600, dist_m: 12000 }, x || {}), satz = (id, sport, t, n, w, s) => db71.hset('analyse', id, { id, v: 7, date: '2026-12-09', sport, iv: { s: [{ t, n, w, s }] } });
    const senden71 = async (e, uhr) => { await db71.set('data:garmin_einheiten', [e]); await push.nachher(db71, zeit('2026-12-09', uhr)); return (post[post.length - 1] || {}).body || ''; };
    await satz('7101', 'lauf', '5 × 1 km', 5, 246.2, 246); const i1 = await senden71(einh('7101', '07:00', 'running'), '08:30');
    pruefe('„Wie lief’s?“ mit Intervallen: das Ergebnis steht schon in der Mitteilung', /^5 × 1 km im Schnitt mit 4:06 \/km\. Die Auswertung ist da – /.test(i1), i1);
    await satz('7102', 'rad', 'Pyramide 200–\u200b400–\u200b600–\u200b800–\u200b1.000–\u200b1.200–\u200b1.000–\u200b800–\u200b600 m', 9, 283.4, 200); const i2 = await senden71(einh('7102', '10:00', 'road_biking'), '11:30');
    pruefe('„Wie lief’s?“ mit langer Pyramide: sauber gekürzt, nicht mitten in einer Zahl', /^Pyramide 200–400–600–800–1\.000–1\.200–1\.000–800 … im Schnitt mit 283 W\. /.test(i2) && !/\u200b/.test(i2), i2);
    await satz('7103', 'lauf', '6 × 20 s', 6, 190, 20); const i3 = await senden71(einh('7103', '14:00', 'running'), '15:30');
    pruefe('„Wie lief’s?“ mit ein paar Steigerungen: der normale Text', /^Einheit 7103 · 1:00 h · 12,0 km – zwei Antworten/.test(i3), i3);
    srv3.close();

    // Morgen-Push mit der Einheit aus dem Plan (rechner.morgen, abgelegt von der App)
    const T0 = { t: 'Schwelle Rad', m: 75, sp: 'rad', h: 1, y: ['3 statt 4 Wiederholungen', 'am unteren Ende des Zielbereichs'], ya: 1, r: ['locker statt Schwelle Rad', '45 statt 75 min', 'Deckel: Puls unter 140'], ra: 1 };
    const R = (e) => ({ morgen: { v: 1, at: '2026-12-10T20:00', tage: { '2026-12-11': e } } }), H = (ampel, score) => ({ ampel, score, aktuell: true });
    pruefe('Morgen-Push mit Plan: grün – die Einheit wie geplant', push.planSatz(R(T0), '2026-12-11', H('gruen', 82)) === 'Heute: Schwelle Rad, 1:15 h – wie geplant.', push.planSatz(R(T0), '2026-12-11', H('gruen', 82)));
    pruefe('Morgen-Push mit Plan: gelb – angepasst wie auf Heute', push.planSatz(R(T0), '2026-12-11', H('gelb', 55)) === 'Heute angepasst: Schwelle Rad – 3 statt 4 Wiederholungen · am unteren Ende des Zielbereichs.');
    pruefe('Morgen-Push mit Plan: rot – angepasst, höchstens zwei Änderungen', push.planSatz(R(T0), '2026-12-11', H('rot', 30)) === 'Heute angepasst: Schwelle Rad – locker statt Schwelle Rad · 45 statt 75 min.');
    pruefe('Morgen-Push mit Plan: Schutzmodus macht einen grünen Tag rot – mit Grund', push.planSatz(R(Object.assign({}, T0, { x: 'rot', xg: 'Schutzmodus' })), '2026-12-11', H('gruen', 80)) === 'Heute angepasst (Schutzmodus): Schwelle Rad – locker statt Schwelle Rad · 45 statt 75 min.');
    pruefe('Morgen-Push mit Plan: eigene Einstellung → nur empfohlen, nicht angepasst', push.planSatz(R(Object.assign({}, T0, { w: 'plan' })), '2026-12-11', H('gelb', 55)) === 'Heute: Schwelle Rad, 1:15 h. Empfohlen: leichter – 3 statt 4 Wiederholungen · am unteren Ende des Zielbereichs.');
    pruefe('Morgen-Push mit Plan: deine Wahl gilt', push.planSatz(R(Object.assign({}, T0, { w: 'leichter', wa: ['3 statt 4 Wiederholungen'] })), '2026-12-11', H('rot', 30)) === 'Heute leichter: Schwelle Rad – 3 statt 4 Wiederholungen (deine Wahl).');
    const L0 = { t: 'Lockerer Lauf', m: 50, sp: 'laufen', y: ['40 statt 50 min'], r: ['Regenerationslauf statt Lockerer Lauf', '30 statt 50 min'], ra: 1, pv: 'regen', pp: 'Rad statt Laufen – Schmerz am Schienbein', ps: 1 };
    pruefe('Morgen-Push mit Plan: Schmerz nach dem Laufen schlägt Rad vor – auch an einem roten Tag', push.planSatz(R(L0), '2026-12-11', H('rot', 30)) === 'Heute: Lockerer Lauf, 50 min. Empfohlen: Rad statt Laufen – Schmerz am Schienbein. Hält der Schmerz an, ärztlich abklären.');
    pruefe('Morgen-Push mit Plan: Ruhetag, Pause, Renntag, schon erledigt', push.planSatz(R({ ruhe: 1 }), '2026-12-11', H('gruen', 80)) === 'Heute Ruhetag – Erholung gehört zum Training.' && push.planSatz(R({ frei: 1 }), '2026-12-11', null) === 'Heute pausiert – nichts wird verschoben.' && /^Renntag: Ironman Klagenfurt – /.test(push.planSatz(R({ renn: 'Ironman Klagenfurt' }), '2026-12-11', null)) && push.planSatz(R({ fertig: 1 }), '2026-12-11', null) === null);
    pruefe('Morgen-Push mit Plan: ohne frischen Tune bei einer harten Einheit vorsichtig', /Ohne Tune von heute ist „Leichter“ die vorsichtige Wahl/.test(push.planSatz(R(T0), '2026-12-11', { ampel: 'gruen', score: 70, aktuell: false })));
    pruefe('Morgen-Push mit Plan: anderer Tag, falsches Format oder nichts abgelegt → wie bisher', push.planSatz(R(T0), '2026-12-12', H('gruen', 80)) === null && push.planSatz({ morgen: { v: 2, tage: { '2026-12-11': T0 } } }, '2026-12-11', H('gruen', 80)) === null && push.planSatz({}, '2026-12-11', H('gruen', 80)) === null && push.planSatz({ morgen: { v: 1, tage: { '2026-12-11': { t: 42 } } } }, '2026-12-11', H('gruen', 80)) === null);

    // Ende zu Ende: nachricht() rechnet den Tune wie die App und setzt die Einheit des Tages ein
    const db2 = store.fuer('testkonto-v68b'), heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date()), vor = (n) => new Date(Date.parse(heute) - n * 864e5).toISOString().slice(0, 10);
    const N2 = []; for (let i = 40; i >= 0; i--) N2.push({ date: vor(i), hrv: 60 + (i % 5), rhr: 50 + (i % 3), sleep_s: 7.5 * 3600, sleep_need_min: 480, deep_s: 5000, light_s: 15000, rem_s: 7000, awake_s: 900 });
    await db2.set('data:garmin_tage', N2); await db2.set('data:stand', { at: new Date().toISOString(), tage: 41 });
    const ohne = await push.nachricht(db2);
    await db2.set('rechner', { morgen: { v: 1, at: heute + 'T05:00', tage: { [heute]: { t: 'Lange Ausfahrt', m: 180, sp: 'rad', h: 1, y: ['145 statt 180 min'], ya: 1, r: ['locker statt Lange Ausfahrt', '60 statt 180 min'], ra: 1 } } } });
    const mit = await push.nachricht(db2);
    pruefe('Morgen-Push Ende zu Ende: ohne Plan die Tune-Empfehlung, mit Plan die Einheit – Titel bleibt der Tune', !!ohne && !!mit && mit.title === ohne.title && /^Tune /.test(mit.title) && /(Heute: Lange Ausfahrt, 3:00 h|Heute angepasst: Lange Ausfahrt – )/.test(mit.body) && !/Heute: Lange Ausfahrt/.test(ohne.body) && mit.tag === 'morgen', JSON.stringify([ohne && ohne.body, mit && mit.body]));
    await db2.set('rechner', { pause: { art: 'krank', seit: heute }, morgen: { v: 1, at: heute + 'T05:00', tage: { [heute]: { t: 'Lange Ausfahrt', m: 180 } } } });
    const krank = await push.nachricht(db2);
    pruefe('Morgen-Push Ende zu Ende: im Pause-Modus kein Plan-Satz', !!krank && /Pause-Modus/.test(krank.body) && !/Lange Ausfahrt/.test(krank.body), krank && krank.body);
  }

  // 3. Partner (Version 63): verbinden, Freigaben, Stand ohne Rohdaten, Reaktionen, trennen – mit drei erfundenen Konten
  {
    process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'lokal-0123456789-abcdefghijklmnopqrst';
    const nutzer = require('../lib/nutzer'), daten = require('../lib/daten');
    const pp = (n, ok, info) => pruefe('Partner – ' + n, ok, info == null ? '' : JSON.stringify(info).slice(0, 300));
    const wirft = async (fn, code) => { try { await fn(); return false; } catch (e) { return !code || e.code === code; } };
    const a = await nutzer.anlegen('anna@test.local', 'Passwort-123456', {}), b = await nutzer.anlegen('ben@test.local', 'Passwort-123456', {}), c = await nutzer.anlegen('cleo@test.local', 'Passwort-123456', {});
    const A = a.nutzer || a, B = b.nutzer || b, C = c.nutzer || c;
    await store.fuer(A.uid).set('profil', { name: 'Anna' }); await store.fuer(B.uid).set('profil', { name: 'Ben' });
    // erfundene Daten für Anna: 40 Nächte, zwei Einheiten, Zyklus
    const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date()), tag = (n) => new Date(Date.parse(heute) - n * 864e5).toISOString().slice(0, 10);
    const tage = []; for (let i = 40; i >= 0; i--) tage.push({ date: tag(i), hrv: 60 + (i % 5), rhr: 50 + (i % 3), sleep_s: 7.5 * 3600, sleep_need_min: 480, deep_s: 5000, light_s: 15000, rem_s: 7000, awake_s: 900, sleep_start: tag(i + 1) + 'T23:00:00', sleep_end: tag(i) + 'T06:45:00', sleep_resp: 14 });
    await store.fuer(A.uid).set('data:garmin_tage', tage);
    await store.fuer(A.uid).set('data:garmin_einheiten', [{ id: '9001', date: tag(1), start: tag(1) + 'T07:00', type: 'running', name: 'Morgenlauf', dur_s: 3000, moving_s: 2950, dist_m: 9100, avg_hr: 150 }, { id: '9002', date: tag(9), start: tag(9) + 'T07:00', type: 'cycling', name: 'Alt', dur_s: 3600, dist_m: 30000 }]);
    await store.fuer(A.uid).set('rechner', { zyklus: { an: true, starts: [tag(34), tag(6)], sym: { [heute]: { krampf: 3 } } } });
    const e = await nutzer.partnerEinladen(A, { tune: true, erholung: true, training: true, zyklus: false });
    pp('Einladung: Code mit 10 Zeichen, 7 Tage gültig', /^[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(e.code) && e.bis > Date.now() + 6 * 864e5, e.code.length);
    pp('Einladung: der eigene Code lässt sich nicht einlösen', await wirft(() => nutzer.partnerEinloesen(A, e.code), 'eigen'));
    pp('Einladung: ein falscher Code wird abgelehnt', await wirft(() => nutzer.partnerEinloesen(B, 'AAAAA-BBBBB'), 'code'));
    const r = await nutzer.partnerEinloesen(B, e.code.toLowerCase().replace('-', ' '), { tune: true });
    pp('Beitreten: verbunden, mit Namen', r.partner === A.uid && r.name === 'Anna');
    pp('Beitreten: der Code gilt nur einmal', await wirft(() => nutzer.partnerEinloesen(C, e.code), 'code'));
    pp('Zahl der Verbindungen (für die Zeile auf Heute): je eine bei Anna und Ben, keine bei Cleo', (await nutzer.partnerAnzahl(A.uid)) === 1 && (await nutzer.partnerAnzahl(B.uid)) === 1 && (await nutzer.partnerAnzahl(C.uid)) === 0);
    const fa = await nutzer.partnerFreigabe(A.uid, B.uid), fb = await nutzer.partnerFreigabe(B.uid, A.uid);
    pp('Freigaben: Anna zeigt, was sie beim Einladen gewählt hat; Ben den Standard mit seiner Wahl', fa.teilt.erholung === true && fa.teilt.zyklus === false && fb.teilt.tune === true && fb.teilt.erholung === false && fb.teilt.training === true, [fa, fb]);
    pp('Freigaben: Fremde sehen nichts', (await nutzer.partnerFreigabe(A.uid, C.uid)) === null && (await nutzer.partnerFreigabe(C.uid, A.uid)) === null);
    let U = await daten.partnerUebersicht(B);
    const P = U.partner[0];
    pp('Übersicht für Ben: Anna mit Tune, Erholung und Aktivitäten – ohne Zyklus', U.partner.length === 1 && P.name === 'Anna' && P.stand.tune && P.stand.tune.score > 0 && P.stand.erholung && /^\d:\d\d$/.test(P.stand.erholung.schlaf_hm) && P.stand.training.n === 1 && P.stand.training.liste[0].name === 'Morgenlauf' && P.stand.training.liste[0].km === 9.1 && !('zyklus' in P.stand), P.stand);
    pp('Übersicht: keine Rohdaten – nur die genannten Felder', JSON.stringify(Object.keys(P.stand).sort()) === JSON.stringify(['erholung', 'stand', 'training', 'tune']) && JSON.stringify(Object.keys(P.stand.training.liste[0]).sort()) === JSON.stringify(['date', 'id', 'km', 'min', 'name', 'sport']), Object.keys(P.stand));
    await nutzer.partnerTeilen(A, B.uid, { erholung: false, zyklus: true });
    U = await daten.partnerUebersicht(B);
    pp('Freigabe geändert: Erholung weg, Zyklus da – mit Tag, Phase und Beschwerden heute', !('erholung' in U.partner[0].stand) && U.partner[0].stand.zyklus && U.partner[0].stand.zyklus.tag === 7 && U.partner[0].stand.zyklus.beschwerden === 'stark', U.partner[0].stand.zyklus);
    const UA = await daten.partnerUebersicht(A);
    pp('Übersicht für Anna: Ben zeigt Tune (noch ohne Daten) und Aktivitäten', UA.partner[0].name === 'Ben' && UA.partner[0].stand.tune.score === null && UA.partner[0].stand.training.n === 0 && !('erholung' in UA.partner[0].stand), UA.partner[0].stand);
    // Reaktionen
    const l1 = await nutzer.reaktionSetzen(B, A.uid, { art: 'like', bezug: { typ: 'einheit', id: '9001', d: tag(1), titel: 'Morgenlauf' } });
    const k1 = await nutzer.reaktionSetzen(B, A.uid, { art: 'kommentar', text: '  Stark!\n\n\n\nWeiter so  ', bezug: { typ: 'einheit', id: '9001', d: tag(1), titel: 'Morgenlauf' } });
    pp('Reaktion: Like und Kommentar liegen bei Anna', l1.art === 'like' && k1.text === 'Stark!\n\nWeiter so' && (await nutzer.reaktionenBei(A.uid)).length === 2);
    pp('Reaktion: Übersicht – Anna hat zwei neue, Ben sieht seine eigenen an Annas Lauf', (await daten.partnerUebersicht(A)).neu === 2 && (await daten.partnerUebersicht(A)).bekommen[0].von_name === 'Ben' && (await daten.partnerUebersicht(B)).partner[0].meine.length === 2);
    const l2 = await nutzer.reaktionSetzen(B, A.uid, { art: 'like', bezug: { typ: 'einheit', id: '9001' } });
    pp('Reaktion: ein zweites Like nimmt das erste zurück', l2.weg === true && (await nutzer.reaktionenBei(A.uid)).length === 1);
    pp('Reaktion: leerer Kommentar und fehlender Bezug werden abgelehnt', (await wirft(() => nutzer.reaktionSetzen(B, A.uid, { art: 'kommentar', text: '  ', bezug: { typ: 'tag', d: heute } }))) && (await wirft(() => nutzer.reaktionSetzen(B, A.uid, { art: 'like', bezug: { typ: 'einheit' } }))));
    pp('Reaktion: Fremde können nicht reagieren', await wirft(() => nutzer.reaktionSetzen(C, A.uid, { art: 'like', bezug: { typ: 'tag', d: heute } }), 'kein_zugriff'));
    pp('Reaktion: gesehen markieren', (await nutzer.reaktionenGesehen(A)) === 1 && (await daten.partnerUebersicht(A)).neu === 0);
    pp('Reaktion: Cleo kann Bens Kommentar nicht löschen, Anna (der er gilt) schon', (await nutzer.reaktionWeg(C, A.uid, k1.id)) === false && (await nutzer.reaktionWeg(A, A.uid, k1.id)) === true);
    await nutzer.reaktionSetzen(A, B.uid, { art: 'kommentar', text: 'Danke', bezug: { typ: 'tag', d: heute } });
    pp('Trennen: beide Einträge und die gegenseitigen Reaktionen sind weg', (await nutzer.partnerTrennen(B.uid, A.uid)) === true && (await nutzer.partnerFreigabe(A.uid, B.uid)) === null && (await daten.partnerUebersicht(A)).partner.length === 0 && (await nutzer.reaktionenBei(B.uid)).length === 0);
    // Grenze und Konto löschen
    const e2 = await nutzer.partnerEinladen(A, {}), e3 = await nutzer.partnerEinladen(A, {});
    pp('Einladung: eine neue ersetzt die alte', await wirft(() => nutzer.partnerEinloesen(B, e2.code), 'code'));
    await nutzer.partnerEinloesen(B, e3.code);
    await nutzer.loeschen(B);
    pp('Konto gelöscht: die Verbindung verschwindet bei der anderen Person', (await daten.partnerUebersicht(A)).partner.length === 0 && (await store.fuer(A.uid).hget('partner', B.uid)) === null);
  }

  // 4. Wetter zu Einheiten (Version 65): nur eingeschaltet, nur eigene Einheiten, nur geprüfte Werte – und der Coach sieht keine Koordinaten.
  //    Zwei erfundene Konten; nichts geht ins Netz (das Wetter fragt in der App der Browser ab, hier kommt nur das Ergebnis an).
  {
    process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'lokal-0123456789-abcdefghijklmnopqrst';
    const nutzer = require('../lib/nutzer'), daten = require('../lib/daten'), auth = require('../lib/auth'), api = require('../lib/api/data.js');
    const pw = (n, ok, info) => pruefe('Wetter – ' + n, ok, info == null ? '' : JSON.stringify(info).slice(0, 300));
    const d = await nutzer.anlegen('dora@test.local', 'Passwort-123456', {}), e = await nutzer.anlegen('emil@test.local', 'Passwort-123456', {}), Dn = d.nutzer || d, En = e.nutzer || e, db = store.fuer(Dn.uid);
    await db.set('data:garmin_einheiten', [{ id: '7001', date: '2026-06-10', start: '2026-06-10T09:30', type: 'running', name: 'Morgenlauf', dur_s: 5400, dist_m: 15000, lat: 49.02, lon: 12.1, ort: 'Regensburg', hoehe_m: 350, tz_min: 120 }, { id: '7002', date: '2026-06-11', start: '2026-06-11T18:00', type: 'indoor_cycling', name: 'Rolle', dur_s: 3600 }]);
    const rufe = async (n, methode, body) => { const res = { statusCode: 0, kopf: {}, text: '', setHeader(k, v) { this.kopf[k] = v; }, end(s) { this.text = s || ''; } }; await api({ method: methode, url: '/api/data', headers: { cookie: auth.sessionCookie(n).split(';')[0], host: 'x' }, body }, res); return { status: res.statusCode, json: res.text ? JSON.parse(res.text) : null }; };
    const wx = { v: 1, t: 18.5, ta: 17, te: 20, rh: 58, w: 19.2, wr: 8, wb: 38, r: 0.4, p: 974, st: [[-30, 16, 12, 350, 0], [30, 18, 20, 10, 0.4]] };
    const aus = await rufe(Dn, 'POST', { wetter: { 7001: wx } });
    pw('ausgeschaltet nimmt der Server nichts an', aus.status === 409 && aus.json.code === 'wetter_aus' && Object.keys(await db.hgetall('wetter')).length === 0, aus);
    await db.set('rechner', { wx: { an: true, seit: '2026-06-10' } });
    const an = await rufe(Dn, 'POST', { wetter: { 7001: Object.assign({ lat: 49.0234, ort: 'x', fremd: 1 }, wx), 7002: Object.assign({}, wx, { t: 99 }), 9999: wx, 'abc': wx } });
    const liegt = await db.hgetall('wetter');
    pw('eingeschaltet: gespeichert wird nur die eigene Einheit mit gültigen Werten – ohne fremde Felder', an.status === 200 && an.json.gespeichert === 1 && Object.keys(liegt).join() === '7001' && liegt['7001'].t === 18.5 && liegt['7001'].st.length === 2 && !('lat' in liegt['7001']) && !('ort' in liegt['7001']) && !('fremd' in liegt['7001']), [an, Object.keys(liegt)]);
    pw('eine unbekannte Anfrage wird abgelehnt', (await rufe(Dn, 'POST', { wetter: [1, 2] })).status === 400 && (await rufe(Dn, 'POST', {})).status === 400 && (await rufe(Dn, 'POST', { wetter: 'x' })).status === 400);
    const eigen = await daten.laden(db);
    pw('die eigenen Daten enthalten das Wetter als Zeile je Einheit', Array.isArray(eigen.datasets.wetter) && eigen.datasets.wetter.length === 1 && eigen.datasets.wetter[0].id === '7001' && eigen.datasets.wetter[0].w === 19.2 && eigen.datasets.garmin_einheiten[0].lat === 49.02, eigen.datasets.wetter);
    // Coach: mit Training freigegeben sieht er Ort, Höhe und Wetter – aber keine Koordinaten; ohne Training nichts davon
    const ein = await nutzer.coachEinladen(Dn, { erholung: true, training: true });
    await nutzer.coachEinloesen(En, ein.code);
    const C1 = await daten.fuerCoachLaden(En.uid, Dn.uid), c0 = C1.datasets.garmin_einheiten[0];
    pw('Coach mit Training: Ort, Höhe und Wetter – keine Koordinaten', C1.datasets.garmin_einheiten.length === 2 && c0.ort === 'Regensburg' && c0.hoehe_m === 350 && !('lat' in c0) && !('lon' in c0) && C1.datasets.wetter.length === 1 && C1.datasets.wetter[0].t === 18.5 && !JSON.stringify(C1.datasets).includes('"lat"') && !('wx' in C1.rechner), Object.keys(c0));
    pw('der Athlet behält seine Koordinaten', (await daten.laden(db)).datasets.garmin_einheiten[0].lon === 12.1);
    await nutzer.coachRechte(Dn, En.uid, { erholung: true, training: false });
    const C2 = await daten.fuerCoachLaden(En.uid, Dn.uid);
    pw('Coach ohne Training: weder Einheiten noch Wetter', C2.datasets.garmin_einheiten.length === 0 && C2.datasets.wetter.length === 0, [C2.datasets.garmin_einheiten.length, C2.datasets.wetter.length]);
    await store.fuer(En.uid).set('rechner', { wx: { an: true } });
    const fremdSchreibt = await rufe(En, 'POST', { wetter: { 7001: Object.assign({}, wx, { t: -5 }) } });
    pw('ein anderes Konto kann zu fremden Einheiten kein Wetter ablegen – auch mit eingeschaltetem Wetter', fremdSchreibt.status === 200 && fremdSchreibt.json.gespeichert === 0 && Object.keys((await store.fuer(En.uid).hgetall('wetter')) || {}).length === 0 && (await db.hgetall('wetter'))['7001'].t === 18.5, fremdSchreibt);
    const weg = await rufe(Dn, 'POST', { wetter: null });
    pw('Ausschalten löscht alles Wetter des Kontos', weg.status === 200 && weg.json.geloescht === true && Object.keys((await db.hgetall('wetter')) || {}).length === 0 && (await daten.laden(db)).datasets.wetter.length === 0, weg);
    const ohne = { statusCode: 0, setHeader() {}, end() {} }; await api({ method: 'POST', url: '/api/data', headers: { host: 'x' }, body: { wetter: { 7001: wx } } }, ohne);
    pw('ohne Anmeldung geht nichts', ohne.statusCode === 401);
  }

  // 5. Version 69: Strecke ohne Koordinaten (an beiden Enden 500 m kürzer), Gerätenamen, Jahresgespräch und Gedächtnis
  //    im Konto (eigene Worte bis 160 Zeichen), Mahlzeiten und Checkliste im Tagebuch, was der Coach davon sieht
  {
    process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'lokal-0123456789-abcdefghijklmnopqrst';
    const nutzer = require('../lib/nutzer'), daten = require('../lib/daten'), auth = require('../lib/auth');
    const { streckeAus } = require('../lib/analyse'), { geraeteListe } = require('../lib/garmin');
    const p9 = (n, ok, info) => pruefe('Version 69 – ' + n, ok, info == null ? '' : JSON.stringify(info).slice(0, 300));
    // Strecke: 10 km Kreis, alle 5 m ein Punkt
    const lat = [], lon = [], dist = [], R0 = 10000 / (2 * Math.PI);
    for (let d = 0; d <= 10000; d += 5) { const a = d / R0; lat.push(48.1 + (R0 * Math.sin(a)) / 110540); lon.push(11.5 + (R0 * (1 - Math.cos(a))) / (111320 * Math.cos((48.1 * Math.PI) / 180))); dist.push(d); }
    const st = streckeAus({ lat, lon, dist }, 'running');
    p9('Strecke: an beiden Enden 500 m kürzer', st && st.von_km === 0.5 && st.bis_km === 9.5 && st.kuerzung_m === 500, st && [st.von_km, st.bis_km]);
    p9('Strecke: keine Koordinaten, nur die Form (ganze Zahlen, 10-m-Schritte)', st && st.xy.every((x) => Number.isInteger(x)) && !/48\.1|11\.5/.test(JSON.stringify(st)) && st.xy.length / 2 <= 160 && st.xy.length / 2 >= 100);
    p9('Strecke: volle Kilometer als Marken (1 bis 9)', st && st.km.filter((x, i) => i % 2 === 1).join() === '1,2,3,4,5,6,7,8,9', st && st.km);
    p9('Strecke: drinnen, ohne GPS und unter 2 km gibt es keine', streckeAus({ lat, lon, dist }, 'treadmill_running') === null && streckeAus({ lat: null, lon, dist }, 'running') === null && streckeAus({ lat: lat.slice(0, 300), lon: lon.slice(0, 300), dist: dist.slice(0, 300) }, 'running') === null);
    const nullen = lat.map(() => 0); p9('Strecke: Punkte bei 0/0 (kein GPS) zählen nicht', streckeAus({ lat: nullen, lon: nullen, dist }, 'running') === null);
    // Geräte
    const G = geraeteListe([{ deviceId: 3456789012, productDisplayName: 'Garmin Forerunner 965', primaryActivityTrackerIndicator: true }, { deviceId: '3456789013', displayName: 'Index S2' }, { deviceId: 'x', productDisplayName: 'Edge' }, { productDisplayName: 'ohne Kennung' }, null]);
    p9('Geräte: Name ohne „Garmin“, Art erkannt, Ungültiges fällt weg', G && G.length === 2 && G[0].name === 'Forerunner 965' && G[0].art === 'uhr' && G[0].primaer === true && G[1].art === 'waage', G);
    p9('Geräte: unbekannte Antwort → nichts', geraeteListe(null) === null && geraeteListe({ x: 1 }) === null && geraeteListe([]) === null && geraeteListe({ devices: [{ deviceId: 1, productDisplayName: 'Edge 1050' }] })[0].art === 'rad');
    // Konto: Jahresgespräch, Gedächtnis, Checkliste, Stil, Ernährung
    const k = await nutzer.anlegen('jana69@test.local', 'Passwort-123456', {}), K = k.nutzer || k, db = store.fuer(K.uid);
    const ruf = async (api, url, methode, body) => { const res = { statusCode: 0, kopf: {}, text: '', setHeader(x, v) { this.kopf[x] = v; }, end(t) { this.text = t || ''; } }; await api({ method: methode, url, headers: { cookie: auth.sessionCookie(K).split(';')[0], host: 'x' }, body }, res); return { status: res.statusCode, json: res.text ? JSON.parse(res.text) : null }; };
    const rech = require('../lib/api/rechner.js'), ck = require('../lib/api/checkin.js');
    const t160 = 'W'.repeat(160), t161 = 'W'.repeat(161), t70 = 'L'.repeat(70);
    const r1 = await ruf(rech, '/api/rechner', 'POST', { jahr: { v: 1, schritt: 3, a: { ziel: { c: ['gesund'], t: t160 }, zu: { t: t161 } } }, gedaechtnis: { n: [['ziel', t160, '2026-12-18', 'Jahresgespräch'], ['lang', t161, '2026-12-18', 'x']] }, liste: { i: [['plan', 'Training laut Plan', 1], ['e1', t70, 0]] }, stil: { s: 'glass', f: ['ocean'], ort: 'berge' }, ernaehrung: { kh: 'auto', fe: 75 }, geraete: { uhr: 'Forerunner 965' } });
    const RR = await db.get('rechner');
    p9('Konto: eigene Worte bis 160 Zeichen bleiben, längere fallen weg', r1.status === 200 && RR.jahr.a.ziel.t === t160 && !('t' in RR.jahr.a.zu) && RR.gedaechtnis.n.length === 2 && RR.gedaechtnis.n[0][1] === t160 && RR.gedaechtnis.n[1].length === 3, RR.gedaechtnis);
    p9('Konto: in der Checkliste gilt die alte Grenze von 60 Zeichen', RR.liste.i[0][1] === 'Training laut Plan' && RR.liste.i[1].length === 2, RR.liste);
    p9('Konto: Stil, Ernährung und Geräte gespeichert', RR.stil.s === 'glass' && RR.stil.f[0] === 'ocean' && RR.ernaehrung.kh === 'auto' && RR.geraete.uhr === 'Forerunner 965');
    p9('Konto: null löscht', (await ruf(rech, '/api/rechner', 'POST', { stil: null })).status === 200 && !('stil' in (await db.get('rechner'))));
    // Version 70: bearbeitete Einheiten und Vorlagen – prüfen, begrenzen, zusammenführen
    {
      const jetzt = Date.now(), tagK = new Date(jetzt + 864e5).toISOString().slice(0, 10) + '#laufen#schwelle', E = (id, at, b, o) => Object.assign({ id, sp: 'laufen', art: 'm1000', at, b: b || [{ k: 'haupt', w: 6, m: 1000, z: 5, a: 'pace', v: 255, p: 120, pa: 'trab' }] }, o);
      const sende = async (bk) => { const r = await ruf(rech, '/api/rechner', 'POST', { baukasten: bk }); return Object.assign(r, { bk: r.json.baukasten }); };
      const a = await sende({ v: 1, l: [E('vorlage1', jetzt, null, { t: 'Meine 1.000er', n: 'Zeile 1\nZeile 2' })], e: { [tagK]: E('einheit1', jetzt) }, x: [] });
      p9('Baukasten: Vorlage und Einheit gespeichert, Werte unverändert, Umbruch in der Notiz bleibt', a.status === 200 && a.bk.l[0].b[0].v === 255 && a.bk.l[0].b[0].w === 6 && a.bk.l[0].n === 'Zeile 1\nZeile 2' && a.bk.e[tagK].id === 'einheit1', a.bk);
      const f = await sende({ v: 1, l: [E('kaputt01', jetzt, [{ k: 'x', w: 999, m: 1e9, z: 77, a: 'pace', v: 1, p: -5, u: ['<b>', 'skipping'], x: 'a'.repeat(300) }, { k: 'haupt' }, null]), { id: 'x' }, E('ohneblck', jetzt, [])], e: { 'kein-datum': E('einheit2', jetzt) }, x: 'nein' });
      const fb = (f.bk.l.find((y) => y.id === 'kaputt01') || { b: [{}] }).b;
      p9('Baukasten: falsche Werte rücken an die Grenze oder fallen weg', f.status === 200 && fb.length === 1 && fb[0].w === 60 && fb[0].m === 300000 && fb[0].z === 6 && fb[0].v === 120 && fb[0].p === 0 && fb[0].u.join() === 'skipping' && fb[0].x.length === 120 && !f.bk.l.some((y) => y.id === 'ohneblck') && Object.keys(f.bk.e).length === 1, fb);
      p9('Baukasten: ein zweites Gerät mit altem Stand löscht nichts', f.bk.l.some((y) => y.id === 'vorlage1') && !!f.bk.e[tagK]);
      const w = await sende({ v: 1, l: [], e: {}, x: [['vorlage1', jetzt + 5], [tagK, jetzt + 5]] }), alt = await sende({ v: 1, l: [E('vorlage1', jetzt)], e: { [tagK]: E('einheit1', jetzt) }, x: [] });
      p9('Baukasten: Gelöschtes bleibt gelöscht, auch wenn ein altes Gerät es noch schickt', !w.bk.l.some((y) => y.id === 'vorlage1') && !w.bk.e[tagK] && !alt.bk.l.some((y) => y.id === 'vorlage1') && !alt.bk.e[tagK], alt.bk);
      const n = await sende({ v: 1, l: [], e: { [tagK]: E('einheit1', jetzt + 9) }, x: [] }); p9('Baukasten: neu gespeichert ist wieder da, der Plan bleibt unberührt', !!n.bk.e[tagK] && (await db.get('rechner')).stil === undefined);
      const v = await sende({ v: 1, l: Array.from({ length: 60 }, (_, i) => E('v' + String(i).padStart(7, '0'), jetzt + 20 + i)), e: {}, x: [] }); p9('Baukasten: höchstens 40 Vorlagen, die neuesten', v.bk.l.length === 40 && v.bk.l[0].id === 'v0000059');
      p9('Baukasten: null löscht', (await ruf(rech, '/api/rechner', 'POST', { baukasten: null })).status === 200 && !('baukasten' in (await db.get('rechner'))));
    }
    // Tagebuch: Mahlzeiten und Checkliste
    const heute = new Date().toISOString().slice(0, 10);
    const t1 = await ruf(ck, '/api/checkin', 'POST', { art: 'tagebuch', date: heute, p: 40, m: [['Haferflocken <b>mit</b> Quark', 32, 70, 9]], c: ['mobil', 'mobil', 'licht'] });
    p9('Tagebuch: Mahlzeit gespeichert, Zeichen wie < > entfernt, Checkliste ohne Doppelte', t1.status === 200 && t1.json.row.m[0][0] === 'Haferflocken bmit/b Quark' && t1.json.row.m[0][2] === 70 && t1.json.row.c.join() === 'mobil,licht' && t1.json.row.p === 40, t1.json);
    p9('Tagebuch: falsche Mahlzeit oder Kennung → 400', (await ruf(ck, '/api/checkin', 'POST', { art: 'tagebuch', date: heute, m: [['x', 1, 2]] })).status === 400 && (await ruf(ck, '/api/checkin', 'POST', { art: 'tagebuch', date: heute, m: [['x', 400, 2, 3]] })).status === 400 && (await ruf(ck, '/api/checkin', 'POST', { art: 'tagebuch', date: heute, c: ['Mobil!'] })).status === 400 && (await ruf(ck, '/api/checkin', 'POST', { art: 'tagebuch', date: heute, m: new Array(13).fill(['a', 1, 1, 1]) })).status === 400);
    p9('Tagebuch: Speichern ohne m und c löscht beides (die App schickt sie immer mit)', (await ruf(ck, '/api/checkin', 'POST', { art: 'tagebuch', date: heute, p: 10 })).json.row.m === undefined);
    // Coach: sieht Geräte und Makro-Ziele (mit Freigabe), nie Jahresgespräch, Gedächtnis, Checkliste, Stil
    await db.set('data:garmin_geraete', G); await ruf(rech, '/api/rechner', 'POST', { stil: { s: 'night' }, gedaechtnis: { n: [['n1', 'geheim', '2026-12-18', 'Eigene Notiz']] } });
    const eigen = await daten.laden(db);
    p9('Daten: die Geräteliste kommt mit', eigen.datasets.garmin_geraete.length === 2 && eigen.datasets.garmin_geraete[0].name === 'Forerunner 965');
    const c = await nutzer.anlegen('coach69@test.local', 'Passwort-123456', {}), C = c.nutzer || c, ein = await nutzer.coachEinladen(K, { erholung: true, training: true, koerper: true });
    await nutzer.coachEinloesen(C, ein.code);
    const CL = await daten.fuerCoachLaden(C.uid, K.uid), cr = CL.rechner || {};
    p9('Coach: sieht Geräte und Makro-Ziele, nicht Jahresgespräch, Gedächtnis, Checkliste, Stil, Geräte-Angabe', CL.datasets.garmin_geraete.length === 2 && cr.ernaehrung && !cr.jahr && !cr.gedaechtnis && !cr.liste && !cr.stil && !cr.geraete, Object.keys(cr));
    await nutzer.loeschen(K); await nutzer.loeschen(C);
  }

  console.log(fehler ? fehler + ' Fehler' : 'Alles in Ordnung.');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
