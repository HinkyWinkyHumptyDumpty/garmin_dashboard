// Alle Datensätze des angemeldeten Nutzers in einem Abruf. Unverändert seit dem letzten Abruf → 304 ohne Inhalt.
// POST { wetter: { <Einheit>: { … } } } (Version 65): Wetter zu eigenen Einheiten ablegen – die App fragt Open-Meteo und schickt nur
// das verdichtete Ergebnis (Temperatur, Wind, Niederschlag …). Nur mit eingeschaltetem Wetter (rechner.wx.an); jeder Wert wird geprüft.
// POST { wetter: null } löscht alles Wetter des Kontos.
const crypto = require('crypto');
const { laden, fuerCoachLaden, coachListe } = require('../lib/daten');
const nutzer = require('../lib/nutzer');
const store = require('../lib/store');
const { send, handler, query, body } = require('../lib/http');
const AM = require('../public/alltag-motor.js');

// Version 59: ?coach=1 → die Athleten des angemeldeten Coaches mit ihrer Lage · ?athlet=<uid> → die freigegebenen Daten
// dieses Athleten (nur mit Zugriff; nur lesen) · ?athlet=<uid>&serie=<id> → Verlauf einer Einheit, wenn Training freigegeben ist
const etagVon = (wer, daten) => '"' + crypto.createHash('sha1').update(wer + JSON.stringify(daten)).digest('base64url') + '"';
async function alsCoach(req, res, ctx, athlet, serie) {
  const kein = () => send(res, 403, { fehler: 'Kein Zugriff – der Athlet hat die Freigabe beendet oder dich nicht eingeladen.', code: 'kein_zugriff' });
  if (serie) {
    const z = await nutzer.coachZugriff(ctx.uid, athlet);
    if (!z) return kein();
    return send(res, 200, { serie: z.rechte.training && /^\d{1,20}$/.test(serie) ? await store.fuer(athlet).hget('serie', serie) : null });
  }
  const daten = await fuerCoachLaden(ctx.uid, athlet);
  if (!daten) return kein();
  await nutzer.coachGesehen(ctx.uid, athlet);
  daten.konto = { uid: ctx.uid, email: ctx.nutzer.email, garmin: !!ctx.nutzer.garmin, garmin_seit: ctx.nutzer.garmin_seit || null, rolle: ctx.nutzer.rolle || 'athlet' };
  const etag = etagVon(ctx.uid + '|' + athlet, daten);
  if (req.headers['if-none-match'] === etag) { res.statusCode = 304; res.setHeader('ETag', etag); res.setHeader('Cache-Control', 'no-store'); return res.end(); }
  send(res, 200, Object.assign(daten, { etag }), { ETag: etag });
}

async function wetterAblegen(req, res, ctx) {
  const b = await body(req);
  if (b.wetter === null) { await ctx.db.del('wetter'); return send(res, 200, { ok: true, geloescht: true }); }
  if (!b.wetter || typeof b.wetter !== 'object' || Array.isArray(b.wetter)) return send(res, 400, { fehler: 'Unbekannte Anfrage.' });
  const r = (await ctx.db.get('rechner')) || {};
  if (!(r.wx && r.wx.an === true)) return send(res, 409, { fehler: 'Das Wetter zu deinen Einheiten ist ausgeschaltet.', code: 'wetter_aus' });
  const E = new Set(((await ctx.db.get('data:garmin_einheiten')) || []).map((e) => String(e.id))), L = [];
  for (const [id, x] of Object.entries(b.wetter).slice(0, 150)) { if (!/^\d{1,20}$/.test(id) || !E.has(id)) continue; const wx = AM.deutung.wetterSauber(x); if (wx) L.push([id, wx]); }
  for (let i = 0; i < L.length; i += 12) await Promise.all(L.slice(i, i + 12).map(([id, wx]) => ctx.db.hset('wetter', id, wx)));
  return send(res, 200, { ok: true, gespeichert: L.length });
}

module.exports = handler(async (req, res, ctx) => {
  if (req.method === 'POST') return wetterAblegen(req, res, ctx); // Version 65
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { fehler: 'Methode nicht erlaubt.' });
  const q = query(req), id = q.get('serie'), athlet = q.get('athlet'); // serie: Verlauf einer Einheit für den Einheiten-Check
  if (q.get('coach')) return send(res, 200, await coachListe(ctx.nutzer)); // Version 59
  if (athlet) return alsCoach(req, res, ctx, athlet, id);
  if (id) return send(res, 200, { serie: /^\d{1,20}$/.test(id) ? await ctx.db.hget('serie', id) : null });
  const aktiv = await ctx.db.get('aktiv');
  if (!aktiv || Date.now() - aktiv > 6 * 3600e3) await ctx.db.set('aktiv', Date.now()); // für den Cron: wer die App nutzt, bekommt Abrufe
  const daten = await laden(ctx.db);
  daten.konto = { uid: ctx.uid, email: ctx.nutzer.email, garmin: !!ctx.nutzer.garmin, garmin_seit: ctx.nutzer.garmin_seit || null, rolle: ctx.nutzer.rolle || 'athlet', partner: await nutzer.partnerAnzahl(ctx.uid), angelegt: ctx.nutzer.angelegt || null }; // partner (Version 63): Zahl der Verbindungen – erst damit fragt die App den Stand ab
  const etag = etagVon(ctx.uid, daten);
  if (req.headers['if-none-match'] === etag) {
    res.statusCode = 304; res.setHeader('ETag', etag); res.setHeader('Cache-Control', 'no-store');
    return res.end();
  }
  send(res, 200, Object.assign(daten, { etag }), { ETag: etag });
});
