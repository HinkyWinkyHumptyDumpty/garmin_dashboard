// Version 71: liest Garmins Originaldatei einer Einheit (FIT, meist in einem ZIP) – ohne fremde Pakete.
// Wozu: Der Verlauf aus der Schnittstelle kennt keine Runden, beim Schwimmen im Becken nicht einmal die Strecke. In der Datei
// stehen die Runden mit ihrer Rolle (Aufwärmen, Belastung, Erholung), jede Bahn, die Schritte des Workouts mit ihren Zielen,
// die Schwellen, mit denen die Uhr gerechnet hat, und die VO2max nach der Einheit.
// Es werden nur die Nachrichten gelesen, die gebraucht werden; Koordinaten bleiben außen vor. Alles ist gegen kaputte und
// übergroße Dateien abgesichert: lieber kein Ergebnis als ein falsches.
const zlib = require('zlib');

const MAX_AUS = 48 * 1024 * 1024; // so groß darf die entpackte Datei höchstens sein (24 Stunden im Sekundentakt liegen weit darunter)

/* ---------- ZIP ---------- */
const istZip = (b) => b.length > 30 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
const istFit = (b) => b.length > 14 && (b[0] === 12 || b[0] === 14) && b.toString('latin1', 8, 12) === '.FIT';
// → die FIT-Dateien aus dem ZIP (oder die Datei selbst, wenn Garmin sie unverpackt schickt)
function auspacken(buf) {
  if (!Buffer.isBuffer(buf)) buf = Buffer.from(buf);
  if (istFit(buf)) return [buf];
  if (!istZip(buf)) return [];
  let ende = -1; // das Inhaltsverzeichnis steht am Schluss
  for (let i = buf.length - 22; i >= 0 && i >= buf.length - 65557; i--) if (buf.readUInt32LE(i) === 0x06054b50) { ende = i; break; }
  if (ende < 0) return [];
  const n = buf.readUInt16LE(ende + 10), out = []; let p = buf.readUInt32LE(ende + 16);
  for (let k = 0; k < n && k < 20 && p + 46 <= buf.length; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const art = buf.readUInt16LE(p + 10), klein = buf.readUInt32LE(p + 20), gross = buf.readUInt32LE(p + 24), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), kopf = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl); p += 46 + nl + xl + cl;
    if (!/\.fit$/i.test(name) || gross > MAX_AUS || kopf + 30 > buf.length || buf.readUInt32LE(kopf) !== 0x04034b50) continue;
    const ab = kopf + 30 + buf.readUInt16LE(kopf + 26) + buf.readUInt16LE(kopf + 28), roh = buf.subarray(ab, ab + klein);
    let d = null; try { d = art === 0 ? roh : art === 8 ? zlib.inflateRawSync(roh, { maxOutputLength: MAX_AUS }) : null; } catch (e) { d = null; }
    if (d && istFit(d)) out.push(d);
  }
  return out;
}

/* ---------- FIT: Grundtypen und Nachrichten ---------- */
// Grundtyp → [Bytes, Leser, ungültiger Wert]
const TYP = {
  0x00: [1, (b, p) => b[p], 0xff], 0x01: [1, (b, p) => b.readInt8(p), 0x7f], 0x02: [1, (b, p) => b[p], 0xff],
  0x83: [2, (b, p, g) => (g ? b.readInt16BE(p) : b.readInt16LE(p)), 0x7fff], 0x84: [2, (b, p, g) => (g ? b.readUInt16BE(p) : b.readUInt16LE(p)), 0xffff],
  0x85: [4, (b, p, g) => (g ? b.readInt32BE(p) : b.readInt32LE(p)), 0x7fffffff], 0x86: [4, (b, p, g) => (g ? b.readUInt32BE(p) : b.readUInt32LE(p)), 0xffffffff],
  0x07: [1, null, 0], 0x88: [4, (b, p, g) => (g ? b.readFloatBE(p) : b.readFloatLE(p)), null], 0x89: [8, (b, p, g) => (g ? b.readDoubleBE(p) : b.readDoubleLE(p)), null],
  0x0a: [1, (b, p) => b[p], 0], 0x8b: [2, (b, p, g) => (g ? b.readUInt16BE(p) : b.readUInt16LE(p)), 0], 0x8c: [4, (b, p, g) => (g ? b.readUInt32BE(p) : b.readUInt32LE(p)), 0], 0x0d: [1, (b, p) => b[p], 0xff],
  0x8e: [8, (b, p, g) => Number(g ? b.readBigInt64BE(p) : b.readBigInt64LE(p)), null], 0x8f: [8, (b, p, g) => Number(g ? b.readBigUInt64BE(p) : b.readBigUInt64LE(p)), null], 0x90: [8, (b, p, g) => Number(g ? b.readBigUInt64BE(p) : b.readBigUInt64LE(p)), null],
};
// Nachricht → { Feldnummer: [Name, Teiler, Abzug] } – nur, was gebraucht wird (Nummern aus Garmins FIT-Profil)
const NACHRICHT = {
  0: { 0: ['art'] }, // file_id: 4 = Aktivität
  7: { 1: ['hf_max'], 2: ['lthr'], 3: ['ftp'] }, // zones_target
  18: { 2: ['start'], 5: ['sport'], 6: ['unter'], 7: ['s_elapsed', 1000], 8: ['s', 1000], 9: ['m', 100], 44: ['becken', 100] }, // session
  19: { 253: ['ende'], 254: ['i'], 2: ['start'], 7: ['s_elapsed', 1000], 8: ['s', 1000], 9: ['m', 100], 10: ['zuege'], 15: ['hf'], 16: ['hfx'], 17: ['kad'], 19: ['w'], 23: ['rolle'], 24: ['ausloeser'], 32: ['bahnen'], 33: ['np'], 35: ['bahn0'], 38: ['stil'], 40: ['aktiv'], 71: ['schritt'] }, // lap
  20: { 253: ['t'], 3: ['hf'] }, // record: nur Zeit und Puls (fürs Becken – alles andere kommt aus dem Verlauf)
  26: { 4: ['sport'], 6: ['n'], 8: ['name'] }, // workout
  27: { 254: ['i'], 0: ['name'], 1: ['dauer_art'], 2: ['dauer'], 3: ['ziel_art'], 4: ['ziel'], 5: ['von'], 6: ['bis'], 7: ['rolle'] }, // workout_step
  101: { 254: ['i'], 2: ['start'], 3: ['s_elapsed', 1000], 4: ['s', 1000], 5: ['zuege'], 7: ['stil'], 9: ['kad'], 12: ['aktiv'] }, // length
  140: { 7: ['met'] }, // von Garmin nicht dokumentiert: VO2max als MET × 65536
  216: { 0: ['bezug'], 11: ['hf_max'], 13: ['lthr'], 15: ['ftp'] }, // time_in_zone
};

/* Liest die Nachrichten der Datei → { Nummer: [Zeile, …] }. mitPuls: auch die Sekundenwerte (nur fürs Schwimmen nötig) */
function nachrichten(b, mitPuls) {
  const kopf = b[0], laenge = b.readUInt32LE(4), ende = Math.min(b.length, kopf + laenge), DEF = new Map(), out = {};
  let p = kopf, zeit = 0;
  while (p < ende) {
    const h = b[p++]; let lokal, versatz = null;
    if (h & 0x80) { lokal = (h >> 5) & 3; versatz = h & 31; } // verkürzter Kopf mit Zeitversatz
    else if (h & 0x40) { // Definition
      if (p + 5 > ende) break;
      const gross = b[p + 1] === 1, nr = gross ? b.readUInt16BE(p + 2) : b.readUInt16LE(p + 2), n = b[p + 4]; p += 5;
      if (p + n * 3 > ende) break;
      const F = []; let len = 0; for (let i = 0; i < n; i++, p += 3) { F.push([b[p], b[p + 1], b[p + 2], len]); len += b[p + 1]; }
      if (h & 0x20) { const m = b[p++]; for (let i = 0; i < m; i++, p += 3) len += b[p + 1]; } // Felder fremder Apps: nur überspringen
      const N = NACHRICHT[nr], lese = N && (nr !== 20 || mitPuls) ? F.filter((f) => N[f[0]] || f[0] === 253) : null;
      DEF.set(h & 15, { nr, gross, len, lese, N }); continue;
    } else lokal = h & 15;
    const D = DEF.get(lokal); if (!D) break; // ohne Definition ist die Datei ab hier nicht lesbar
    if (p + D.len > ende) break;
    if (D.lese) {
      const z = {};
      for (const [num, groesse, typ, ab] of D.lese) {
        const T = TYP[typ]; if (!T) continue; const q = p + ab;
        if (typ === 0x07) { const roh = b.subarray(q, q + groesse), e = roh.indexOf(0), s = roh.toString('utf8', 0, e < 0 ? groesse : e).trim(); if (s && D.N[num]) z[D.N[num][0]] = s.slice(0, 60); continue; }
        if (groesse < T[0]) continue; const v = T[1](b, q, D.gross); if (v == null || v === T[2] || !isFinite(v)) continue; // bei Listen zählt der erste Wert
        if (num === 253) zeit = v;
        const F = D.N[num]; if (F) z[F[0]] = F[1] ? v / F[1] : v;
      }
      if (versatz != null) { zeit = (zeit & ~31) + versatz + (versatz < (zeit & 31) ? 32 : 0); if (D.N[253]) z[D.N[253][0]] = zeit; }
      (out[D.nr] = out[D.nr] || []).push(z);
    }
    p += D.len;
  }
  return out;
}

/* ---------- Auswerten ---------- */
const ROLLE = { 0: 'aktiv', 1: 'pause', 2: 'ein', 3: 'aus', 4: 'pause', 5: 'aktiv', 6: 'aktiv' };
const STIL = { 0: 'kraul', 1: 'ruecken', 2: 'brust', 3: 'delfin', 4: 'technik', 5: 'gemischt', 6: 'lagen' };
const zw = (x, lo, hi) => (x != null && isFinite(x) && x >= lo && x <= hi ? x : null);
/* Ziel eines Workout-Schritts → { art: 'v' (m/s) | 'hf' (Schläge) | 'hf_pct' (% HFmax) | 'w' (Watt) | 'ftp' (% FTP), von, bis }
   oder { art: 'hf_zone' | 'w_zone' | 'v_zone', zone }. Garmin legt Watt mit + 1000 und Schläge mit + 100 ab, sonst sind es Prozent. */
function zielVon(s) {
  const z = s.ziel, a = s.ziel_art, eigen = !z, lo = s.von, hi = s.bis;
  if (a === 0 || a === 12) { if (eigen && lo > 0 && hi > 0) return { art: 'v', von: Math.min(lo, hi) / 1000, bis: Math.max(lo, hi) / 1000 }; return zw(z, 1, 10) ? { art: 'v_zone', zone: z } : null; }
  if (a === 1 || a === 13) { if (eigen && lo > 0 && hi > 0) return lo > 100 && hi > 100 ? { art: 'hf', von: Math.min(lo, hi) - 100, bis: Math.max(lo, hi) - 100 } : lo <= 100 && hi <= 100 ? { art: 'hf_pct', von: Math.min(lo, hi), bis: Math.max(lo, hi) } : null; return zw(z, 1, 5) ? { art: 'hf_zone', zone: z } : null; }
  if (a === 4 || (a >= 7 && a <= 10)) { if (eigen && lo > 0 && hi > 0) return lo >= 1000 && hi >= 1000 ? { art: 'w', von: Math.min(lo, hi) - 1000, bis: Math.max(lo, hi) - 1000 } : lo < 1000 && hi < 1000 ? { art: 'ftp', von: Math.min(lo, hi), bis: Math.max(lo, hi) } : null; return zw(z, 1, 7) ? { art: 'w_zone', zone: z } : null; }
  return null;
}
/* Eine Datei → { sport, becken, runden, bahnen, schritte, workout, vo2, ftp, lthr, hf_max, puls } – fehlt etwas, fehlt der Teil.
   runden: [{ von, bis, s, m, rolle, ausloeser (0 = Taste), schritt, bahnen, hf, hfx, w, zuege }] – von/bis in Sekunden auf der Uhr */
function lese(buf, o) {
  const dateien = auspacken(buf); if (!dateien.length) return null;
  const B = dateien.sort((a, b) => b.length - a.length)[0]; let M;
  try { M = nachrichten(B, !!(o && o.puls)); } catch (e) { return null; }
  const S = (M[18] || [])[0] || {}, out = { sport: S.sport == null ? null : S.sport, unter: S.unter == null ? null : S.unter, runden: [], schritte: [] };
  if (S.becken) out.becken = zw(S.becken, 5, 200);
  let t = 0;
  (M[19] || []).slice(0, 1500).forEach((r) => {
    const s = zw(r.s, 0, 86400 * 3); if (s == null) return;
    const x = { von: +t.toFixed(1), bis: +(t + s).toFixed(1), s: +s.toFixed(1), rolle: ROLLE[r.rolle] || 'aktiv' }; t += s;
    if (r.rolle == null) x.ohneRolle = 1;
    if (zw(r.m, 0, 1e6) != null) x.m = Math.round(r.m);
    ['ausloeser', 'schritt', 'hf', 'hfx', 'w', 'zuege', 'bahn0'].forEach((k) => { if (r[k] != null) x[k] = r[k]; });
    if (r.aktiv != null) x.bahnen = r.aktiv; if (r.start) x.start = r.start;
    out.runden.push(x);
  });
  (M[27] || []).slice(0, 300).sort((a, b) => (a.i || 0) - (b.i || 0)).forEach((s, i) => {
    const x = { i: s.i == null ? i : s.i, rolle: s.rolle == null ? null : ROLLE[s.rolle] || null };
    if (s.dauer_art === 0 || s.dauer_art === 28 || s.dauer_art === 31) { if (zw(s.dauer, 1, 1e8)) x.s = s.dauer / 1000; } else if (s.dauer_art === 1) { if (zw(s.dauer, 1, 1e8)) x.m = s.dauer / 100; }
    else if (s.dauer_art >= 6 && s.dauer_art <= 13) { x.wdh = zw(s.ziel, 1, 200); x.ab = s.dauer; }
    const z = x.wdh ? null : zielVon(s); if (z) x.ziel = z; if (s.name) x.name = s.name;
    out.schritte.push(x);
  });
  const W = (M[26] || [])[0]; if (W && out.schritte.length) out.workout = W.name || '';
  if (M[101] && M[101].length) {
    out.bahnen = []; let u = 0;
    M[101].slice(0, 4000).forEach((l) => { const s = zw(l.s, 0, 36000); if (s == null) return; const x = { von: +u.toFixed(1), s: +s.toFixed(2), aktiv: l.aktiv !== 0 }; u += s; if (l.zuege != null) x.zuege = l.zuege; if (l.stil != null && STIL[l.stil]) x.stil = STIL[l.stil]; if (l.start) x.start = l.start; out.bahnen.push(x); });
  }
  if (M[20] && M[20].length && o && o.puls) { const t0 = S.start || M[20][0].t; out.puls = M[20].filter((r) => r.t && r.hf > 30 && r.hf < 240).map((r) => [r.t - t0, r.hf]); out.t0 = t0; }
  // Schwellen, mit denen die Uhr gerechnet hat · VO2max nach der Einheit (Werte unter 10 sind Rauschen)
  const TZ = (M[216] || []).filter((x) => x.bezug === 18).concat(M[7] || []);
  for (const [k, lo, hi] of [['ftp', 50, 600], ['lthr', 90, 220], ['hf_max', 110, 230]]) { const x = TZ.map((y) => zw(y[k], lo, hi)).find((v) => v != null); if (x != null) out[k] = x; }
  const met = (M[140] || []).map((x) => (x.met == null ? null : (x.met * 3.5) / 65536)).filter((v) => zw(v, 15, 95) != null).pop(); if (met != null) out.vo2 = +met.toFixed(1);
  return out;
}

module.exports = { lese, auspacken, nachrichten, zielVon };
