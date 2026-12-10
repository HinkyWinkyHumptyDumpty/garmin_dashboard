// Version 67: ein Eingang für alle Server-Funktionen.
// Vercel Hobby erlaubt höchstens zwölf Funktionen je Bereitstellung. Bisher war jede Datei in api/ eine eigene Funktion –
// alle zwölf Plätze waren belegt. Jetzt ist das hier die einzige Funktion; die Arbeit machen die Dateien in lib/api/.
//
// So kommt eine Anfrage an: vercel.json leitet /api/<name> hierher (der Rewrite greift nur, wenn es keine Datei
// mit diesem Namen gibt) und hängt ?weg=<name> an. Der Name steht außerdem noch im Pfad – beides wird geprüft.
// Neue Funktionen: Datei in lib/api/ anlegen und unten eine Zeile ergänzen. Mehr ist nicht nötig.
//
// Jeder Weg steht als fester require-Text da, damit Vercel beim Bündeln alle Dateien findet (Datei-Verfolgung).
// Geladen wird eine Datei erst beim ersten Aufruf – ein Check-in lädt also nicht den ganzen Garmin-Abruf.
const WEGE = {
  checkin: () => require('../lib/api/checkin'),
  css: () => require('../lib/api/css'),
  data: () => require('../lib/api/data'),
  fueling: () => require('../lib/api/fueling'),
  kalender: () => require('../lib/api/kalender'),
  konto: () => require('../lib/api/konto'),
  login: () => require('../lib/api/login'),
  profil: () => require('../lib/api/profil'),
  push: () => require('../lib/api/push'),
  rechner: () => require('../lib/api/rechner'),
  refresh: () => require('../lib/api/refresh'),
  wettkampf: () => require('../lib/api/wettkampf'),
};

// Welcher Weg ist gemeint? Zuerst der Pfad (/api/konto), dann ?weg= aus dem Rewrite. Nur Kleinbuchstaben, nur bekannte Namen.
function wegVon(req) {
  let u;
  try { u = new URL(req.url || '/', 'http://x'); } catch (e) { return null; }
  const m = /^\/api\/([a-z]+)\/?$/.exec(u.pathname);
  const name = m && m[1] !== 'index' ? m[1] : String(u.searchParams.get('weg') || '');
  return /^[a-z]{1,20}$/.test(name) && Object.prototype.hasOwnProperty.call(WEGE, name) ? name : null;
}

module.exports = async (req, res) => {
  const name = wegVon(req);
  if (!name) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(JSON.stringify({ fehler: 'Diesen Weg gibt es nicht.' }));
  }
  return WEGE[name]()(req, res);
};
module.exports.wegVon = wegVon;
module.exports.WEGE = Object.keys(WEGE);
