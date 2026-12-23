/* Dreiklang · Tutorial (Version 12, ergänzt in Version 13)
   Jede Funktion in einfachen Worten: was sie bringt, wie du sie nutzt und wo du sie findest – sortiert nach Bereich und
   danach, wie ambitioniert du trainierst (Einsteiger brauchen keinen CdA-Rechner). Dazu eine Tour in 2 Minuten.
   Ab 60 Jahren (Geburtsjahr im Profil) schlägt Heute die Tour einmal vor. Gespeichert wird nur auf dem Gerät
   (localStorage tf:tutorial = { gesehen, weg }). */
(function () {
  'use strict';
  /* ---------- Version 64: Was ist neu ----------
     Nach einem Update zeigt Heute einmal ein Blatt mit dem Wichtigsten; die ganze Liste steht im Profil unter „Was ist neu“.
     Pflege: bei jeder Auslieferung NEU_STAND erhöhen und die Version oben in NEU eintragen – der mitgelieferte Test gleicht
     die Nummer mit der README ab. Gemerkt wird im Konto (rechner.neu = { v }) und zusätzlich auf dem Gerät: Das Blatt
     erscheint je Konto einmal, nicht auf jedem Gerät neu. Wer sein Konto gerade erst angelegt hat, sieht es nicht.
     Je Version: v, wann (Jahr-Monat – als Zahl, damit das Quellenregister darin keine Quelle sieht), punkte.
     Je Punkt: id, Symbol, Farbe, Titel, was es dir bringt (ein Satz ohne Punkt), Ziel (Route; null = nur Text). Wahlweise
     fokus (nur in diesem Fokus der App), sport (nur mit dieser Sportart), zyklus (nur, wo die App den Zyklus zeigt),
     leise (steht in der Liste, aber nicht im Blatt). Der wichtigste Punkt einer Version steht zuerst. */
  const NEU_STAND = 71, NEU_BASIS = 60; // Basis: die letzte Version vor „Was ist neu“ – wer von dort kommt, sieht alles danach
  const NEU = [
    { v: 71, wann: '2026-12', punkte: [
      { id: 'kapitel', icon: 'i-list', farbe: 'blue', titel: 'Analyse in Kapiteln', text: 'Oben das Urteil und die ganze Einheit als Bild, darunter Überblick bis Technik', ziel: 'training/buch' },
      { id: 'intervalle', icon: 'i-timer', farbe: 'green', titel: 'Jedes Intervall einzeln', text: 'Ob du sie getroffen hast, was sie gebracht haben und ob du besser wirst', ziel: 'training/buch' },
      { id: 'ausdauer', icon: 'i-flame', farbe: 'pink', titel: 'Dein Ausdauerwert', text: 'Motor, Schwelle, Haltbarkeit und Grundlage in einer Zahl, mit Verlauf', ziel: 'training/entwicklung' },
      { id: 'schwellen', icon: 'i-gauge', farbe: 'orange', titel: 'Schwellen ohne Test', text: 'Schwellentempo, FTP und CSS, geschätzt aus deinen Einheiten', ziel: 'training/entwicklung', fokus: ['performance', 'fitness'] },
      { id: 'bahnen', icon: 'i-swim', farbe: 'blue', titel: 'Schwimmen Bahn für Bahn', text: 'Jede Bahn mit Tempo und Zügen, Sätze werden erkannt', ziel: 'training/buch', sport: 'schwimmen', leise: true },
      { id: 'ergebnis', icon: 'i-check', farbe: 'green', titel: 'Ergebnis nach dem Check', text: 'Nach „Wie lief’s?“ steht gleich da, was die Einheit gebracht hat', ziel: 'heute', leise: true }] },
    { v: 70, wann: '2026-12', punkte: [
      { id: 'editor', icon: 'i-edit', farbe: 'blue', titel: 'Einheiten bearbeiten', text: 'Trainingsart wechseln, Wiederholungen, Pausen und Zielwerte ändern', ziel: 'training/plan' },
      { id: 'katalog', icon: 'i-book', farbe: 'orange', titel: 'Trainingskatalog', text: '72 Trainingsarten in vier Stufen, dazu deine eigenen Vorlagen', ziel: 'training/bibliothek' },
      { id: 'drucken', icon: 'i-print', farbe: 'mint', titel: 'Einheit drucken', text: 'Ein Blatt für den Beckenrand mit Bahnen, Abgang und Übungen', ziel: 'training/bibliothek' },
      { id: 'tippen', icon: 'i-check', farbe: 'green', titel: 'Tippen trifft wieder', text: 'Unsichtbare Meldungen fangen nach dem Scrollen nichts mehr ab', ziel: 'heute', leise: true },
      { id: 'zeiten', icon: 'i-clock', farbe: 'indigo', titel: 'Zeiten eintippen', text: 'Den Doppelpunkt setzt Dreiklang: aus 94000 wird 9:40:00', ziel: 'rennen/rechner', leise: true },
      { id: 'zielzeit', icon: 'i-target', farbe: 'pink', titel: 'Rennrechner mit deinem Ziel', text: 'Er misst dich an der Zielzeit aus Saison oder Profil', ziel: 'rennen/rechner', fokus: ['performance', 'fitness'], leise: true }] },
    { v: 69, wann: '2026-12', punkte: [
      { id: 'jahr', icon: 'i-target', farbe: 'pink', titel: 'Dein Jahr 2027', text: '12 Fragen, eine nach der anderen – jede beginnt mit deinen Daten', ziel: 'profil/jahr' },
      { id: 'liste', icon: 'i-list', farbe: 'green', titel: 'Heute abhaken', text: 'Deine Tages-Checkliste – vieles hakt sich von selbst ab', ziel: 'heute' },
      { id: 'strecke', icon: 'i-pin', farbe: 'mint', titel: 'Strecke ohne Zuhause', text: 'Deine Runde als Linie, an beiden Enden 500 m kürzer', ziel: 'heute' },
      { id: 'ernaehrung', icon: 'i-food', farbe: 'orange', titel: 'Ernährung', text: 'Makros gegen deine Ziele, Mahlzeiten eintragen, Eiweiß der Woche', ziel: 'gesundheit/ernaehrung' },
      { id: 'rennplan', icon: 'i-flag', farbe: 'red', titel: 'Rennplan', text: 'Alle Rennen mit Phasen auf einer Linie, dazu Woche und Zonen', ziel: 'rennen/plan', fokus: ['performance', 'fitness'] },
      { id: 'weiss', icon: 'i-brain', farbe: 'indigo', titel: 'Was Dreiklang weiß', text: 'Ziele, Regeln und Werte mit Herkunft – deine Worte löschbar', ziel: 'profil/gedaechtnis' },
      { id: 'stile', icon: 'i-sliders', farbe: 'blue', titel: 'Fünf neue Stile', text: 'Glass, Calm, Editorial, Night, Kinetic – mit Farben und Bild', ziel: 'profil/darstellung' },
      { id: 'quellen', icon: 'i-sync', farbe: 'gray', titel: 'Datenquellen', text: 'Jede Quelle mit Stand; neben Garmin-Daten steht dein Gerät', ziel: 'profil/daten', leise: true }] },
    { v: 68, wann: '2026-12', punkte: [
      { id: 'schmerz', icon: 'i-shield', farbe: 'red', titel: 'Schmerz zählt am Morgen', text: 'Tut nach dem Laufen etwas weh, schlägt Heute Rad oder Schwimmen vor', ziel: 'heute', fokus: ['performance', 'fitness'] },
      { id: 'push', icon: 'i-bell', farbe: 'pink', titel: 'Mitteilungen mit Plan', text: 'Morgens nennt der Push deine Einheit, nach dem Training fragt er, wie es lief', ziel: 'profil/push' },
      { id: 'probe', icon: 'i-flag', farbe: 'green', titel: 'Generalprobe', text: 'Rad und Lauf hintereinander: vier Ampeln für Tempo, Essen, Puls und Laufstart', ziel: 'training/buch', sport: 'rad' },
      { id: 'darm', icon: 'i-drop', farbe: 'orange', titel: 'Fueling-Kurve', text: 'Kohlenhydrate pro Stunde bis zum Rennen – mit deinem nächsten Übungsschritt', ziel: 'training/fueling', sport: 'rad' },
      { id: 'uebernehmen', icon: 'i-check', farbe: 'blue', titel: 'Übernehmen im Rückblick', text: 'Was sich ändern soll, geht mit einem Tipp in deinen Plan', ziel: 'heute/woche' },
      { id: 'leiste', icon: 'i-heart', farbe: 'pink', titel: 'Partner ganz oben', text: 'Oben auf Heute siehst du klein, wie es deinen Partnern geht', ziel: 'heute', leise: true },
      { id: 'schrift', icon: 'i-schrift', farbe: 'indigo', titel: 'Schrift wie am iPhone', text: 'Dreiklang folgt der Textgröße deines iPhones, Rückfragen kommen als Aktionsblatt', ziel: 'profil/bedienung', leise: true }] },
    { v: 67, wann: '2026-12', punkte: [
      { id: 'heute', icon: 'i-target', farbe: 'green', titel: 'Dein Training heute', text: 'Die Tune-Karte sagt, welche Einheit dran ist und wie hart – mit Grund', ziel: 'heute', fokus: ['performance', 'fitness'] },
      { id: 'nachher', icon: 'i-check', farbe: 'orange', titel: 'Check nach der Einheit', text: 'Wie hart, ob etwas wehtut, bei langen Einheiten die Kohlenhydrate', ziel: 'heute' },
      { id: 'rueckblick', icon: 'i-cal', farbe: 'blue', titel: 'Wochenrückblick', text: 'Jeden Montag: was letzte Woche war und höchstens drei Dinge, die sich ändern', ziel: 'heute/woche' },
      { id: 'ios', icon: 'i-ring', farbe: 'indigo', titel: 'Wie auf dem iPhone', text: 'Große Titel, schwebende Reiter, Blätter zum Wegziehen, Farben wie dein Gerät', ziel: 'profil/darstellung' },
      { id: 'aufgeraeumt', icon: 'i-tool', farbe: 'gray', titel: 'Aufgeräumt', text: 'Rechner, Bibliothek und Schweißrate stehen im Profil unter „Werkzeuge“', ziel: 'profil', leise: true }] },
    { v: 66, wann: '2026-12', punkte: [
      { id: 'gesicht', icon: 'i-ring', farbe: 'green', titel: 'Neues Gesicht', text: 'Dunkel und ruhig, große Zahlen, dein Tune auf einer Skala – Hell bleibt wählbar', ziel: 'profil/darstellung' },
      { id: 'bereiche', icon: 'i-bolt', farbe: 'orange', titel: 'Drei Bereiche', text: 'Heute, Training und Gesundheit – Rennen liegt jetzt unter Training', ziel: 'training' },
      { id: 'ebenen', icon: 'i-list', farbe: 'blue', titel: 'Erst das Wichtigste', text: 'Jede Seite zeigt zuerst eine Karte – die anderen klappen per Tipp auf', ziel: null },
      { id: 'profil', icon: 'i-trophy', farbe: 'gold', titel: 'Spiel und Wissen im Profil', text: 'Level, Quests, Trophäen und alle Erklärungen liegen hinter deinem Profilbild', ziel: 'profil' }] },
    { v: 65, wann: '2026-12', punkte: [
      { id: 'fazit', icon: 'i-flag', farbe: 'green', titel: 'Fazit zu jeder Einheit', text: 'Was du richtig gemacht hast, was nicht rund lief und was es fürs Rennen bringt', ziel: 'training/buch' },
      { id: 'te', icon: 'i-bolt', farbe: 'orange', titel: 'Trainingseffekt in Worten', text: 'Was eine 3,1 bedeutet – mit Stufe, Lage und deinem eigenen Vergleich', ziel: 'training/buch', fokus: ['performance', 'fitness'] },
      { id: 'wetter', icon: 'i-cloud', farbe: 'blue', titel: 'Wetter zur Einheit', text: 'Temperatur und Wind vor Ort – und was sie Tempo oder Zeit gekostet haben', ziel: 'training/buch' },
      { id: 'vomax', icon: 'i-lungs', farbe: 'teal', titel: 'VO2max erklärt', text: 'Wie die Zahl entsteht und warum sie nach einer Pause schnell zurückkommt', ziel: 'gesundheit/fitness', fokus: ['performance', 'fitness'] }] },
    { v: 64, wann: '2026-12', punkte: [
      { id: 'neu', icon: 'i-list', farbe: 'green', titel: 'Was ist neu', text: 'Nach jedem Update siehst du einmal, was dazugekommen ist', ziel: null, leise: true }] },
    { v: 63, wann: '2026-12', punkte: [
      { id: 'partner', icon: 'i-heart', farbe: 'pink', titel: 'Partner', text: 'Zeigt euch, wie es euch geht, und schickt ein Herz zur Einheit', ziel: 'profil/partner' },
      { id: 'zyklus', icon: 'i-ring', farbe: 'pink', titel: 'Zyklus', text: 'Periode und Beschwerden eintragen – Tune und Plan rechnen damit', ziel: 'gesundheit/zyklus', zyklus: true },
      { id: 'konto', icon: 'i-flame', farbe: 'indigo', titel: 'Fitness & Form in Worten', text: 'Fitness minus Müdigkeit ergibt deine Form – als Satz und auf einer Skala', ziel: 'training/form', fokus: ['performance', 'fitness'] }] },
    { v: 62, wann: '2026-12', punkte: [
      { id: 'regler', icon: 'i-sliders', farbe: 'green', titel: 'Regler für jede Einheit', text: 'Von Auslassen bis härter einstellen – die Woche gleicht aus', ziel: 'training/plan' },
      { id: 'verlauf', icon: 'i-wave', farbe: 'blue', titel: 'Verlauf einer Einheit', text: 'Kilometer, Intervalle und Anstiege einzeln auswerten', ziel: 'training/buch', fokus: ['performance', 'fitness'] },
      { id: 'technik', icon: 'i-run', farbe: 'orange', titel: 'Lauftechnik im Plan', text: 'Dein Schwerpunkt und das passende Aufwärmen stehen in jedem Lauf', ziel: 'training/laufen', fokus: ['performance', 'fitness'], sport: 'laufen' },
      { id: 'ziele', icon: 'i-target', farbe: 'gold', titel: 'Zielzeiten', text: 'Ziel je Distanz eintragen und sehen, was bis dahin fehlt', ziel: 'rennen/ziele', fokus: ['performance'] }] },
    { v: 61, wann: '2026-11', punkte: [
      { id: 'gym', icon: 'i-dumbbell', farbe: 'purple', titel: 'Zeit im Gym', text: 'Kraft zählt mit der ganzen Zeit im Gym, nicht nur mit den Sätzen', ziel: 'training/gym' },
      { id: 'band', icon: 'i-shoe', farbe: 'teal', titel: 'Laufband', text: 'Läufe als Laufband markieren und die Strecke vom Display übernehmen', ziel: 'training/buch', sport: 'laufen' }] },
  ];
  const NEU_MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const neuWann = (w) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(w || '') ? NEU_MONAT[+w.slice(5) - 1] + ' ' + w.slice(0, 4) : ''); // '2026-12' → „Dezember 2026“
  // Passt ein Punkt zu dieser Person? o: { fokus, sport: [Sportarten], zyklus: zeigt die App den Zyklus? } – fehlt eine Angabe, passt er
  function neuPasst(p, o) {
    o = o || {};
    if (p.fokus && o.fokus && !p.fokus.includes(o.fokus)) return false;
    if (p.sport && Array.isArray(o.sport) && o.sport.length && !o.sport.includes(p.sport)) return false;
    if (p.zyklus && o.zyklus === false) return false;
    return true;
  }
  // Was nach <gesehen> dazugekommen ist → { versionen: [{ v, wann, punkte }] (neueste zuerst), blatt: die wichtigsten bis zu <max> (ohne leise), n: alle ohne leise }
  function neuSeit(gesehen, o, max) {
    const g = +gesehen || 0, versionen = NEU.filter((x) => x.v > g && x.v <= NEU_STAND).map((x) => ({ v: x.v, wann: x.wann, punkte: x.punkte.filter((p) => neuPasst(p, o)) })).filter((x) => x.punkte.length);
    const laut = versionen.reduce((a, x) => a.concat(x.punkte.filter((p) => !p.leise).map((p) => Object.assign({ v: x.v }, p))), []);
    return { versionen, blatt: max > 0 ? laut.slice(0, max) : laut, n: laut.length };
  }
  /* Was dieses Konto schon kennt. o: { konto: Stand aus dem Konto, geraet: Stand auf dem Gerät, angelegt: wann das Konto
     entstand (undefined: noch unbekannt), jetzt } → { warten } | { frisch } (neues Konto: nichts zeigen, Stand merken) | { gesehen } */
  function neuLage(o) {
    o = o || {};
    const z = [o.konto, o.geraet].map((x) => +x).filter((x) => Number.isInteger(x) && x > 0), g = z.length ? Math.max(...z) : null;
    if (g != null) return { gesehen: g };
    if (o.angelegt === undefined) return { warten: true };
    const t = o.angelegt ? Date.parse(o.angelegt) : NaN;
    if (isFinite(t) && (o.jetzt || Date.now()) - t < 24 * 3600e3) return { frisch: true };
    return { gesehen: NEU_BASIS };
  }
  if (typeof module === 'object' && module && module.exports) { module.exports = { NEU_STAND, NEU_BASIS, NEU, neuPasst, neuSeit, neuLage, neuWann }; return; } // Tests in Node – ohne Oberfläche
  const T = window.tfApp;
  if (!T) return;
  const { $, el, svgIco, rowsOf } = T.ui;
  const athlet = () => (rowsOf('athlet') || [])[0] || {};
  const ALTER_TOUR = 60; // ab diesem Alter schlägt Heute die Tour vor
  const lesen = () => { try { return JSON.parse(localStorage.getItem('tf:tutorial')) || {}; } catch (e) { return {}; } };
  const schreiben = (o) => { try { localStorage.setItem('tf:tutorial', JSON.stringify(Object.assign(lesen(), o))); } catch (e) { /* nur Komfort */ } };

  const STUFEN = [[0, 'Einsteiger', 'Das Wichtigste für jeden Tag'], [1, 'Fortgeschritten', 'Dazu Auswertungen und Muster'], [2, 'Leistung', 'Alles – auch Rennrechner, CdA und Fueling']];
  const BEREICHE = [['start', 'Erste Schritte', 'i-play'], ['heute', 'Heute', 'i-ring'], ['training', 'Training', 'i-bolt'], ['rennen', 'Rennen', 'i-flag'], ['gesundheit', 'Gesundheit', 'i-heart'], ['wissen', 'Wissen & Spiel', 'i-book'], ['profil', 'Profil & Daten', 'i-user'], ['coach', 'Coach', 'i-team']]; // Version 59: Coach – für Athleten und für Coaches
  // [Bereich, Stufe (0 alle, 1 ab Fortgeschritten, 2 Leistung), Name, was es bringt, [So geht's], Ziel (Route oder Aktion), braucht Garmin]
  const F = [
    ['start', 0, 'Garmin verbinden', 'Deine Uhr liefert Schlaf, HRV, Ruhepuls und Training – morgens automatisch, tagsüber beim Öffnen der App und alle zehn Minuten, solange sie offen ist.', ['Tippe oben rechts auf dein Profilbild.', 'Wähle „Garmin & Daten“.', 'In Garmin Connect einen Schlüssel erstellen und einfügen – die Anleitung steht direkt dabei.'], 'profil/garmin', false],
    ['start', 0, 'Drei Bereiche', 'Heute sagt, was jetzt zählt. Training plant und wertet aus – bis zum Rennen. Gesundheit zeigt, wie es deinem Körper geht.', ['Unten (am Rechner links) zwischen Heute, Training und Gesundheit wechseln – ein Tipp führt immer zur Übersicht des Bereichs.', 'Rennen findest du unter Training.', 'Profil, Spiel und Wissen liegen hinter deinem Profilbild oben rechts.', 'Oben links führt der Pfeil eine Ebene zurück.'], null, false],
    ['start', 0, 'Karten auf- und zuklappen', 'Jede Seite zeigt zuerst das Wichtigste. Was darunter kommt, steht als Zeile mit Titel und einem Satz da.', ['Den Titel einer Karte antippen: Sie klappt auf – ein zweiter Tipp klappt sie zu.', 'Dreiklang merkt sich je Gerät, welche Karten du offen hast.'], null, false],
    ['start', 0, 'Wohin? – die Suche', 'Jede Seite, jeder Begriff und jedes Rennen in einem Feld – damit du dich in der App nie verlierst.', ['Oben rechts auf die Lupe tippen (am Rechner: Taste „/“ oder Strg + K).', 'Ein Wort eintippen – oder ohne Eingabe die ganze App nach Bereichen ansehen.', 'Oben links steht immer der Weg zurück, zum Beispiel „‹ Training“.'], null, false], // Version 47
    ['start', 0, 'Als App auf dem Handy', 'Dreiklang startet dann wie jede andere App – und kann dir morgens eine Mitteilung schicken.', ['iPhone: in Safari auf „Teilen“ tippen.', '„Zum Home-Bildschirm“ wählen.', 'Dreiklang ab jetzt über das neue Symbol öffnen.'], null, false],
    ['start', 0, 'Über dich', 'Alter, Sportarten und Ziele machen alle Rechnungen persönlich.', ['Profilbild oben rechts → „Über dich“.', 'Geburtsjahr, Sportarten und Wissenslevel eintragen.', 'Für Rad und Laufen zusätzlich im „Athletenprofil“: Gewicht, FTP und Pulsschwellen.'], 'profil/ich', false],
    ['start', 0, 'Fokus der App', 'Alltag & Energie, Fitness & Gym oder Performance – Dreiklang zeigt dann nur, was zu dir passt.', ['Profilbild oben rechts → „Über dich“.', 'Unter „Fokus der App“ wählen.', 'Jederzeit änderbar.'], 'profil/ich', false],
    ['start', 0, 'Mitteilungen', 'Jeden Morgen dein Tune und – mit Plan – deine Einheit des Tages, nach dem Training „Wie lief’s?“. Ohne die App zu öffnen.', ['Profilbild oben rechts → „Mitteilungen“.', '„Push aktivieren“ antippen und erlauben.', 'Darunter: „Wie lief’s?“ nach dem Training (an) und die Abend-Erinnerung (aus) – jeweils ein Schalter.', 'Auf dem iPhone geht das nur in der App vom Home-Bildschirm.'], 'profil/push', false], // Version 68: mit Plan und nach dem Training

    ['heute', 0, 'Tune', 'Eine Zahl für heute: wie bereit dein Körper ist – aus Schlaf, HRV, Ruhepuls und deinem Gefühl.', ['Grün: Training wie geplant.', 'Gelb: lieber kürzer oder lockerer.', 'Rot: Erholung zuerst. Tippe die Karte an, um die Gründe zu sehen.'], 'heute/tagesform', false],
    ['heute', 0, 'Check-in am Morgen', 'Fünf Fragen in 20 Sekunden. Dein Gefühl macht deinen Tune genauer – auch ganz ohne Uhr.', ['Auf Heute „Wie geht’s dir heute?“ antippen.', 'Je Frage 1 bis 5 wählen – 5 ist immer der beste Wert.', 'Unten auf „Speichern“ tippen.'], 'gesundheit/checkin', false],
    ['heute', 0, 'Die Einheit des Tages', 'Unter dem Tune steht die Karte „Heute“: jede geplante Einheit als Zeile – Dauer, wie hart, Zielbereich und der Kern in einem Satz.', ['Zeile antippen: die ganze Einheit im Plan.', '„Anpassen“: ein Regler von Auslassen über leichter und kürzer bis länger oder härter – oder eine andere Sportart.', 'Gym und Pilates & Yoga startest du direkt mit „Starten“.'], 'heute', false],
    ['heute', 0, 'Diese Woche', 'Wie viele Stunden du diese Woche schon trainiert hast und wie viele noch geplant sind – zwei Zahlen und ein Balken. Darunter die sieben Tage als Kalender: erledigt, offen, verpasst.', ['Auf Heute unter der Karte „Heute“.', 'Einen Tag antippen: was geplant ist und was war.', '„Zum Plan“ öffnet die ganze Woche.'], 'heute', false], // Version 51
    ['heute', 0, 'Für gestern nachtragen', 'Vergessen? Bis 12 Uhr kannst du den Check-in oder dein Trinken für gestern nachholen.', ['Vormittags erscheint auf Heute die Zeile „Gestern nachtragen“ – unter deiner Woche.', 'Antippen und wie gewohnt ausfüllen.'], 'heute', false],
    ['heute', 0, 'Dein Training heute', 'In der Tune-Karte steht die Antwort auf „Was trainiere ich heute – und wie hart?“: die Einheit aus deinem Plan, ob Dreiklang sie heute so empfiehlt, und warum.', ['Grüner Punkt: wie geplant. Gelb: „Leichter“ – mit dem, was das konkret heißt, zum Beispiel 40 statt 50 min. Rot: Regeneration oder Pause.', 'Antippen öffnet die Einheit im Plan, „Anpassen“ wählt die Variante.', 'Ohne Plan steht dort, was dein Tune hergibt: Dauer, Pulsgrenze und wie hart.'], 'heute', false], // Version 67
    ['heute', 0, 'Deine Werte der Nacht', 'HRV, Ruhepuls und Schlaf stehen unter dem Tune – ein Tipp zeigt deinen Wert, dein Normal und die letzten 14 Nächte.', ['Auf Heute in der Tune-Karte „HRV“, „Ruhepuls“ oder „Schlaf“ antippen.', 'Die graue Fläche ist dein Normalbereich, der pinke Balken ist heute.', 'Unten geht es zum ganzen Verlauf.'], 'heute', true], // Version 67
    ['heute', 0, 'Check nach der Einheit', 'Nach jeder Lauf-, Rad- und Schwimmeinheit ab 20 Minuten: wie hart es sich angefühlt hat, ob etwas wehtut und – bei langen Einheiten – wie viele Kohlenhydrate pro Stunde du aufgenommen hast. Zehn Sekunden.', ['Auf Heute erscheint „Wie lief’s?“, sobald die Uhr die Einheit geliefert hat.', '„Einchecken“: Gefühl 1 bis 10, ob etwas wehtut und wo, bei langen Einheiten die Gramm pro Stunde.', 'Das fließt ins Fazit der Einheit, in Fueling und in den Wochenrückblick. „Nicht jetzt“ blendet die Karte aus.', 'Tut etwas weh, plant Dreiklang die nächsten zwei Tage vorsichtiger – nach dem Laufen zum Beispiel „Rad statt Laufen“ mit einem Tipp.'], 'heute', true], // Version 67 · Version 68: Schmerz wirkt am nächsten Morgen
    ['heute', 0, 'Heute notiert', 'Trinken, Eiweiß, Koffein und deine Ergänzungen mit einem Tipp.', ['Auf Heute „Mehr für heute“ öffnen, dann „Heute notiert“.', 'Für ein Glas Wasser auf „+250“, für Eiweiß auf „+20“ tippen.'], 'gesundheit/protokoll', false],
    ['heute', 0, 'Abend-Check und Tagesabschluss', 'Drei Stunden vor deiner Bettzeit (sonst ab 19 Uhr): wie dein Tag war, was morgen ansteht, deine Bettzeit – und „Tag abschließen“.', ['Abends erscheint auf Heute die Zeile „Dein Abend“ – antippen klappt sie auf.', 'Unten „Wie war dein Tag?“ wählen und „Tag abschließen“ antippen.', 'Notizen und Einschätzung bleiben nur auf deinem Gerät.'], 'heute', false],
    ['heute', 0, 'Mehr für heute', 'Heute zeigt zuerst deinen Tune mit deinem Training, dann die Einheit des Tages und deine Woche. Alles Weitere liegt eine Zeile tiefer.', ['Auf Heute nach unten zur Zeile „Mehr für heute“.', 'Antippen klappt sie auf: Kennzahlen, Trinken und Eiweiß, Tipps und Rückblicke.'], 'heute', false],

    ['training', 0, 'Mein Plan', 'Fünf Fragen – dann plant Dreiklang jede Woche für dich, passend zu Ziel, Zeit und Tune.', ['Bereich „Training“ → „Plan erstellen“.', 'Sportarten, Ziel, Zeit und Erfahrung wählen.', 'Im „Feinschliff“ kannst du Entlastung, Kraft und Tests genauer einstellen.'], 'training/plan', false],
    ['training', 0, 'Tage verschieben', 'Passt ein Tag nicht? Tausch ihn – der Plan achtet darauf, dass keine zwei harten Tage nebeneinander liegen.', ['Im Plan eine Einheit nach rechts wischen – oder unter der Woche „Tage verschieben“ antippen und am Tag die Pfeile wählen.', 'Zieltag wählen: nur diese Woche oder ab jetzt.'], 'training/plan', false],
    ['training', 0, 'Einheit anpassen: der Regler', 'Ein Regler für jede Einheit: ganz links fällt sie aus, dann Regeneration und „Leichter“, in der Mitte der Plan, rechts wird sie länger oder härter – ein 60-Minuten-Lauf zum Beispiel bis 2 Stunden. Zu jeder Stellung stehen Dauer, Belastung, Wirkung und was sie für deine Woche heißt.', ['Im Plan eine Einheit antippen, dann „Anpassen“ (bei Gym-Einheiten „Umfang anpassen“).', 'Regler schieben oder mit − und + Schritt für Schritt gehen. Bei Intervallen wächst der Hauptteil um eine Stufe.', '„Übernehmen“ – gespeichert auf allen Geräten, „Zurücknehmen“ an der Einheit stellt den Plan wieder her.'], 'training/plan', false],
    ['training', 1, 'Wochen-Ausgleich', 'Machst du eine Ausdauer-Einheit deutlich größer, kürzt der Plan die nächsten lockeren Einheiten etwas – damit die Woche höchstens 10 % über dem Plan liegt. Harte und lange Einheiten bleiben.', ['Im Regler steht unter „Deine Woche“, was der Plan ausgleicht – „Nicht ausgleichen“ schaltet es ab.', 'An einer gekürzten Einheit steht „Ausgleich“ mit dem Grund; „Zurücknehmen“ stellt sie wieder her.'], 'training/plan', false],
    ['training', 0, 'Auf dem Laufband', 'Läufst du im Gym auf dem Band? Der Plan zeigt dir für jeden Abschnitt die Stufe – und danach trägst du ein, was das Display gezeigt hat.', ['Im Plan einen Lauf antippen und „Auf dem Laufband“ einschalten: Bei jedem Abschnitt steht die Stufe in km/h, die Pausen gleich mit.', '1 % Steigung einstellen – dann ist es fast wie draußen.', 'Nach dem Lauf in der Analyse „Auf dem Laufband gelaufen“ einschalten (hat die Uhr das Band aufgezeichnet, ist es schon an) und die Distanz vom Display und deine Stufen eintragen. Dann stimmen Tempo und Kilometer.'], 'training/plan', false],
    ['training', 0, 'Zeit im Gym', 'Bei Kraft zählt die Uhr nur die Sätze. Für deine Belastung zählt die ganze Zeit im Gym – mit den Pausen.', ['In der Analyse einer Krafteinheit steht „Zeit im Gym“: Minuten, Anstrengung und Belastung.', 'Stimmt die Zeit nicht, trag ein, wie lange du da warst, und tippe an, wie anstrengend es war.', 'Hast du das Workout im Gym der App gemacht, kennt Dreiklang die Zeit schon.'], 'training/buch', false],
    ['training', 0, 'Gym-Einheit anpassen', 'Jede Gym-Einheit im Plan zeigt ihre Übungen – und du stellst sie so ein, wie du trainieren willst.', ['Im Plan eine Gym-Einheit antippen: Unter „Dein Workout“ stehen die Übungen.', '„Workout anpassen“: Schwerpunkt und Länge wählen, jede Übung tauschen oder herausnehmen, weitere dazunehmen.', 'Jede Änderung ist sofort gespeichert – „Fertig“ schließt das Blatt. „Workout öffnen“ startet genau dieses Workout; was du dort noch änderst, steht danach auch im Plan.'], 'training/plan', false],
    ['training', 0, 'Tag auswerten', 'Was du an einem Tag gemacht hast, wie es zum Plan passt und was es für Fitness und Form bedeutet.', ['Im Plan auf das Datum eines Tages tippen – oder auf seine Säule unter „Belastung je Tag“.', 'Oben geplant gegen gemacht, darunter jede Einheit mit Einschätzung – antippen öffnet die Analyse.', 'Mit den Pfeilen blätterst du von Tag zu Tag.'], 'training/plan', false],
    ['training', 0, 'In deinen Kalender', 'Deine Einheiten als Termine in Apple Kalender, Google oder Outlook.', ['Training → „Trainingsplan“ → „In Kalender“.', 'Zeitraum, Beginn unter der Woche und am Wochenende und Erinnerung wählen, dann „Exportieren“ – jeder Termin ist so lang wie die Einheit.', 'iPhone: „Alle hinzufügen“ antippen, am besten in einen eigenen Kalender „Training“. Ändert sich dein Plan: dort die alten Termine entfernen und neu exportieren.'], 'kalender', false],
    ['training', 0, 'Gym', 'Programme für deinen Wettkampf, Muskeln antippen oder dein eigenes Workout – jedes Workout zeigt, wofür es im Rennen gut ist.', ['Training → „Gym“ → „Programme“, „Muskeln“ oder „Eigene“.', 'Ein Programm antippen (Läufer-Kraft, Rad & Aero, Schwimm-Zug, Maximalkraft …) – das Workout steht sofort.', 'Die „Einschätzung“ sagt, wofür das Workout im Rennen gut ist – das Dreieck zeigt, wie viel es Schwimmen, Rad und Laufen bringt, darunter die Gründe mit Studie.', 'Dreieck antippen: Schwerpunkt verschieben – eine Ecke nach außen ziehen heißt mehr davon, dafür werden Übungen getauscht.', 'Eine Übung antippen: Der Körper zeigt, welche Muskeln sie trifft – kräftig die Zielmuskeln, hell die mitarbeitenden.', '„Workout starten“: Gewicht und Wiederholungen eintragen, „Satz geschafft“ antippen.', '„Workout abschließen“: sofort gespeichert – mit allen Sätzen, Gewichten und Wiederholungen – und im Trainingsplan abgehakt oder eingetragen.'], 'training/gym', false],
    ['training', 0, 'Im Workout: Sätze, Tausch, Abschluss', 'Was du im Workout änderst, gilt sofort – nichts geht verloren, auch wenn du die App schließt.', ['Wiederholungen eintragen genügt: Der Satz gilt als geschafft, auch ohne Haken.', '„+ Satz“ und „− Satz“ unter jeder Übung: Ein Tipp hängt einen Satz an oder nimmt einen weg.', '„Andere Übung“: vier Vorschläge – oder jede Übung aus dem Menü.', '„Abschluss hinzufügen“: Cardio (Rudergerät, Laufband, Rad …) oder Bauch-Übungen nach dem Hauptteil.', '„Workout erledigt“: Unter „Das hat es gebracht“ steht, wofür die Einheit gut war.'], 'training/gym', false], // Version 52
    ['training', 0, 'Eigenes Workout erstellen', 'Stell dir dein Workout Übung für Übung zusammen – der Nutzen fürs Rennen rechnet live mit.', ['Training → „Gym“ → „Eigene“ → „Neues Workout erstellen“.', 'Übungen suchen oder nach Schwimmen, Rad, Laufen und Rumpf filtern, antippen zum Hinzufügen.', 'Sätze und Wiederholungen mit − und + einstellen, Reihenfolge mit den Pfeilen.', '„Speichern“ oder „Starten“ – gespeicherte Workouts startest du später mit einem Tipp.'], 'training/gym/eigen', false], // Version 27
    ['training', 0, 'Pilates & Yoga', 'Geführte Einheiten mit Timer und Atemkreis, in eigenem, ruhigem Erscheinungsbild – und 5-Minuten-Routinen für zwischendurch.', ['Training → „Pilates & Yoga“.', 'Zeit wählen (5, 10 oder 20 Minuten) und eine Einheit antippen – Kurz-Routinen starten sofort.', 'Dem Timer folgen. Am Ende ist die Einheit gespeichert und steht im Trainingsplan.'], 'training/flow', false],
    ['training', 0, 'Laufen', 'Das Laufbudget schützt vor „zu viel zu schnell“, dazu Schrittfrequenz und Effizienz.', ['Training → „Laufen“.', 'Rot heißt: diese Woche schon mehr als dein Budget.'], 'training/laufen', true],
    ['training', 1, 'Deine Lauftechnik', 'Wie du bei gleichem Tempo läufst – Schrittfrequenz, Bodenkontakt, Auf und Ab –, wohin es sich bewegt und was sich am Ende langer Läufe ändert. Daraus wählt Dreiklang einen Schwerpunkt: Jeder Lauf im Plan bekommt passende Übungen zum Aufwärmen und einen Satz, worauf du unterwegs achtest – mit Grund und Nutzen fürs Rennen.', ['Training → „Laufen“ → Karte „Deine Lauftechnik“.', 'Den Schwerpunkt lässt du wählen oder stellst ihn selbst ein – „Aus“ blendet die Hinweise im Plan aus.', 'Im Plan einen Lauf antippen: „Technik in dieser Einheit“ zeigt Aufwärmen und Hinweis; nach dem Lauf steht in der Analyse, wie es geklappt hat.'], 'training/laufen', true],
    ['training', 1, 'Kraft-Effekt', 'Was deine Gewichte für Rad und Laufen bringen – als Zahl mit Spanne, gerechnet aus deinen eigenen Sätzen.', ['Training → „Gym“: die Karte „Kraft-Effekt“.', 'Bein-Übungen mit Gewicht eintragen – die ersten drei Einheiten je Übung setzen deinen Startwert.', 'Zwei Balken zeigen, was gerade bremst: Regelmäßigkeit oder Kraftzuwachs.', 'Im Rennen-Blatt steht die Zeile „Mit Kraft-Effekt“ – eine Schätzung, deine Vorgaben für Watt und Tempo bleiben.'], 'training/gym', false], // Version 52
    ['training', 1, 'Kraftwerte & Deload', 'Aus deinen Sätzen schätzt Dreiklang deine Maximalkraft – und schlägt eine leichtere Woche vor, wenn es stockt.', ['Sätze im Gym immer mit Gewicht eintragen.', 'Unter jeder Übung steht dein Verlauf; (i) erklärt das Gewicht.'], 'training/gym', false],
    ['training', 1, 'Rad', 'FTP, Leistungskurve und Effizienz – für alle mit Wattmessung.', ['Training → „Rad“.', 'Deine FTP trägst du im Athletenprofil ein oder testest sie im Plan.'], 'training/rad', true],
    ['training', 1, 'Schwimmen', 'Tempo, Technik und dein Schwellentempo (CSS).', ['Training → „Schwimmen“.', 'Einen CSS-Test kannst du direkt dort eintragen.'], 'training/schwimmen', true],
    ['training', 1, 'Fitness & Form', 'Dein Fitness-Konto in drei Zeilen: Fitness minus Müdigkeit ergibt Form – mit einem Satz, was das heute heißt. Auf derselben Seite: Belastungssprünge, Umfang und Intensität.', ['Training → „Fitness & Form“.', 'Oben steht dein Stand von heute Morgen. Der Punkt auf der Skala ist heute, der Ring morgen früh.', 'Form im Minus heißt: Du trainierst mehr als gewohnt – so baut man auf. Im Plus bist du frisch.', 'Weiter unten „Belastungssprünge“: über 1,5 lieber eine ruhigere Woche einlegen.'], 'training/form', true], // Version 67: mit Belastungssprüngen und Umfang & Intensität
    ['training', 1, 'Einheiten-Check', 'Prüft jede Einheit: War locker wirklich locker, hart wirklich hart?', ['Training → „Einheiten“ → oben „Einheiten-Check“.'], 'training/einheiten', true], // Version 67: liegt im Trainingsbuch
    ['rennen', 0, 'Rennen finden', 'Weltkarte und Kalender mit fast 500 Rennen – Ironman, 70.3, Challenge, lokale Triathlons von Sprint bis Langdistanz, Marathons, Halbmarathons und Ultras.', ['Training → „Rennen“ → „Rennen finden“ – oben steht zuerst dein nächstes Ziel.', 'Karte mit zwei Fingern zoomen und schieben (am Laptop Strg + Mausrad), Punkt antippen, „Strecke“.', 'Chips nach Distanz: Langdistanz, Mitteldistanz, Olympisch, Sprint, Marathon, Halbmarathon, Ultra. Unter „Filter“: Veranstalter (Ironman, Challenge, andere), Profil, Wasser, Monat.', 'Im Kalender stehen je Monat zuerst die größten Rennen – „Alle … Rennen im …“ klappt den Rest auf.', 'Hat ein Rennen mehrere Distanzen, wählst du sie auf der Streckenseite – Profil, Prognose und „Als Ziel setzen“ folgen.', '„Passt zu mir“ zeigt die 15 Strecken mit deiner besten Prognose.'], 'rennen/finden', false], // Version 26
    ['rennen', 0, 'Dein nächstes Ziel', 'Rennen öffnet mit deinem Hauptrennen und der ganzen Saison als Band: Phasen, je Rennen ein Balken (Höhe = Belastung) und die Erholung danach.', ['Training → „Rennen“.', 'Mit dem Finger über das Band fahren: Datum, Phase und das nächste Rennen laufen mit.', 'Einen Balken oder eine Zeile der Liste antippen: Belastung, Prognose und „Welcher Platz?“.'], 'rennen', false], // Version 47
    ['rennen', 0, 'Prognose und Platz', 'Für jedes Rennen deiner Saison: die Zeit von heute, die Zeit am Renntag laut Trainingsplan, der Vergleich mit deinen früheren Ergebnissen – und wo du damit im Feld gelandet wärst.', ['Training → „Rennen“ → einen Balken im Band oder eine Zeile der Liste antippen.', 'Unter „Welcher Platz?“ die Zeit schieben, eintippen oder eine Prognose übernehmen.', 'Für den genauen Platz: „Ergebnisliste vom letzten Jahr einfügen“ – Tabelle beim Veranstalter kopieren und einfügen. Ohne Liste steht eine Schätzung als Spanne da.', 'Im Rennrechner steht unter der Gesamtzeit „Welcher Platz wäre das?“ – ein Tipp öffnet das Blatt mit genau dieser Zeit.'], 'rennen', false], // Version 47
    ['rennen', 0, 'Liga-Modus', 'Startest du in einer Liga – 1. oder 2. Bundesliga, Regionalliga, Bayernliga oder Landesliga? Die Renntage kommen automatisch in deine Saison und deinen Trainingsplan.', ['Training → „Rennen“ → „Startest du in einer Liga?“ → deine Liga in der Pyramide antippen. Danach verschwindet die Auswahl – die Renntage stehen in Saison und Plan.', 'Ändern: Training → „Rennen“ → „Rennen im Plan“ (das ist „Plan bearbeiten“ im Trainingsplan). Dort Renntage herausnehmen, „B · mit Mini-Taper“ oder „C · aus dem Training“ wählen oder die Liga wechseln.', 'Im Plan: am Renntag nur das Rennen, am Vortag kurz und locker, danach locker – vor B-Rennen zwei Tage nichts Hartes.'], 'rennen', false], // Version 27, Version 47
    ['rennen', 0, 'Strecke mit Höhenprofil', 'Jedes Rennen mit Profil, Anstiegen, deiner Prognose und Pacing – „Als Ziel setzen“ trägt es in die Saison ein.', ['Training → „Rennen“ → „Rennen finden“ → Karte oder Kalender → Strecke antippen.', 'Rad und Laufen umschalten, Anstiege lesen.', '„Als Ziel setzen“: Renntag wählen, fertig.'], 'rennen', false],
    ['rennen', 0, 'Saison & Rennen', 'Rennen eintragen – mit Countdown, Phasen und Tapering.', ['Training → „Rennen“ → „Saison & Rennen“.', 'Rennen mit Datum und Distanz anlegen.'], 'rennen/saison', false],
    ['training', 0, 'Trainingskatalog', 'Fertige Einheiten für Laufen, Rad und Schwimmen nach Ziel, Dauer, Intensität und Stufe – dazu Kraft und Yoga und deine eigenen Vorlagen.', ['Training → „Trainingskatalog“.', 'Sportart, Ziel und Stufe wählen, Einheit antippen.', '„In den Plan“: Tag wählen, dazu oder statt einer geplanten Einheit.', '„Eigene Einheit bauen“ beginnt mit drei Blöcken.'], 'training/bibliothek', false], // Version 70
    ['rennen', 0, 'Zielzeiten', 'Trag ein, was du schaffen willst – 5 km, 10 km, Halbmarathon, Marathon, Sprint bis Langdistanz. Du siehst, wo du heute stehst, wie groß die Lücke ist, was dafür wachsen muss und wie realistisch das Ziel in deiner Zeit ist. Die Zieltempi stehen danach in deinen Renntempo-Einheiten und in der Analyse deiner Läufe.', ['Training → „Rennen“ → „Zielzeiten“.', 'Distanz wählen, Zeit und Datum eintragen.', 'Karte antippen: Lücke, Hebel und welche Einheiten in deinem Plan darauf einzahlen.'], 'rennen/ziele', false],
    ['rennen', 1, 'Rennrechner', 'Zielzeit rein – Splits, Watt, Tempo und Verpflegung raus.', ['Training → „Rennen“ → „Rennrechner“.', 'Distanz wählen und Zielzeiten anpassen.'], 'rennen/rechner', false],
    ['rennen', 1, 'Renntag-Karte', 'Alle Splits, Watt-Grenzen und Verpflegungszeiten auf einer Karte – zum Ausdrucken, dazu die Packliste.', ['Training → „Rennen“ → „Renntag“.'], 'rennen/renntag', false],
    ['training', 2, 'Rechner: W/kg, CdA, TSS', 'Kleine Rechner für Leistung, Aerodynamik und Trainingsbelastung.', ['Profilbild oben rechts → unter „Werkzeuge“ „Rechner“.'], 'training/werkzeuge', false], // Version 67: im Profil
    ['training', 2, 'Fueling', 'Wie viele Kohlenhydrate pro Stunde du in langen Einheiten aufnimmst – und der nächste Übungsschritt bis zum Rennen.', ['Training → „Fueling“.', 'Oben die Kurve deiner langen Radeinheiten gegen dein Ziel, darunter der nächste Schritt (eine Stufe mehr, etwa alle zwei Wochen).', '„Übungsziel setzen“: lange Radeinheiten im Plan und der Check danach zeigen es.'], 'training/fueling', true], // Version 68: Fueling-Kurve
    ['rennen', 1, 'Schweißrate', 'Wiegen vor und nach dem Training – die Grundlage für dein Trinken im Rennen.', ['Training → „Rennen“ → „Schweißrate“ – oder Profilbild oben rechts → unter „Werkzeuge“.', 'Test eintragen: Gewicht vorher, nachher, getrunken.'], 'rennen/schweiss', false],

    ['gesundheit', 0, 'Gesundheitsbild', 'Zwölf Werte gegen dein eigenes Normal – auf einen Blick, mit den zwei wichtigsten Tipps.', ['Bereich „Gesundheit“.'], 'gesundheit', false],
    ['gesundheit', 0, 'Schlaf', 'Dauer, Phasen, Rhythmus und Schlafschuld.', ['Gesundheit → „Schlaf“.'], 'gesundheit/schlaf', true],
    ['gesundheit', 0, 'Schritte & Stress', 'Dein Tagesziel, Bewegung im Alltag, Stress und Body Battery.', ['Gesundheit → „Schritte & Bewegung“ oder „Stress & Body Battery“.'], 'gesundheit/aktivitaet', false],
    ['gesundheit', 0, 'Frühwarnung & Pause', 'Dreiklang warnt oft, bevor du dich krank fühlst. Im Pause-Modus ist deine Serie geschützt.', ['Bei einer Warnung erscheint sie oben auf Heute.', 'Krank oder Auszeit? Pause-Modus starten – Quests werden zu Erholungs-Quests.'], 'pause', false],
    ['gesundheit', 0, 'Fitness-Alter', 'Wie alt dein Körper wirkt – aus Ausdauer und Ruhepuls geschätzt.', ['Gesundheit → „Fitness-Alter“.', 'Dafür braucht es dein Geburtsjahr im Profil.'], 'gesundheit/fitness', false],
    ['gesundheit', 1, 'VO2max verstehen', 'Unter dem Verlauf deiner VO2max steht, was die Zahl ist und wie Dreiklang sie schätzt. Nach einer Trainingspause zeigt der Block deine Werte davor, direkt danach und jetzt – und erklärt, warum die Zahl schon mit lockerem Training zurückkommt.', ['Gesundheit → „Fitness-Alter“ → Karte „VO2max“.', 'Das graue Band im Verlauf ist die erkannte Pause.', '„Mehr dazu“ aufklappen: was die Zahl nicht zeigt und wo sie schmeichelt.'], 'gesundheit/fitness', false],
    ['gesundheit', 1, 'HRV & Ruhepuls', 'Wie erholt dein Nervensystem ist – mit deinem persönlichen Korridor.', ['Gesundheit → „HRV“.', 'Ein einzelner Tag ist kein Grund zur Sorge – achte auf mehrere Tage.'], 'gesundheit/hrv', true],
    ['training', 0, 'Deine Entwicklung', 'Oben dein Ausdauerwert mit Verlauf und seinen vier Teilen, darunter deine Schwellen (Lauftempo, FTP, CSS), die VO2max und deine besten Watt. Weiter unten, wie sparsam du arbeitest: Herzschläge pro Kilometer, Watt bei gleichem Puls und Zeit pro 100 m gegen vor 3, 6 oder 12 Monaten, dazu Ruhepuls, HRV, Puls-Drift und Laufstil.', ['Training → Karte „Deine Ausdauer“ – auch über Gesundheit → „Deine Entwicklung“.', 'Einen der vier Teile antippen: was dahintersteckt und was ihn hebt.', 'Eine Schwelle antippen: wie sie entstanden ist und ob sie zu deinem Profil passt.'], 'training/entwicklung', true],
    ['training', 1, 'Profi-Modus', 'Der Plan für 17 bis 30 Stunden pro Woche: fast alles locker, Doppeltage, bis zu drei harte Einheiten, Blockwochen und eine Laufbremse – mit dem Rad im Plan.', ['Training → „Trainingsplan“ → „Plan bearbeiten“ → „Wie erfahren bist du?“ → „Profi“.', 'Die Profi-Karte im Plan zeigt jede Woche Stunden, Einheiten, Laufbremse und die nächste Blockwoche.'], 'training/plan', false],
    ['training', 0, 'Warum diese Einheit', 'Das kleine i neben jeder Einheit im Plan: was sie trainiert, warum sie genau so lang ist und nicht kürzer oder länger, warum sie in dieser Woche steht und was sie dir im Rennen bringt. Die Gründe ändern sich mit Phase, Woche und Ziel.', ['Im Plan auf das kleine i neben einer Einheit tippen – auf Heute heißt der Knopf „Warum“.', 'Unten steht, wo du die Wirkung bei dir siehst.'], 'training/plan', false],

    ['wissen', 0, 'Lexikon & Fragen', 'Jeder Begriff einfach erklärt – in der App kannst du unterstrichene Wörter antippen.', ['Profilbild oben rechts → „Begriffe & Fragen“.', 'Oben suchen oder ein Thema wählen.'], 'wissen', false],
    ['wissen', 0, 'Merkliste', 'Artikel und Fragen für später speichern – auf allen Geräten.', ['Im Artikel auf „Merken“ tippen.', 'Wiederfinden unter Profil → „Begriffe & Fragen“ → „Gemerkt“.'], 'wissen', false],
    ['wissen', 0, 'Quests & XP', 'Jeden Tag drei kleine Aufgaben. Alles, was dir guttut, bringt XP – auch Schritte und Schlaf.', ['Profilbild oben rechts → „Quests“: was heute noch XP bringt.', 'Ein Tipp auf eine Quest führt dorthin, wo du sie erledigst – darunter stehen Wochenquests und Boni.'], 'profil/quests', false],
    ['wissen', 0, 'Level & Trophäen', 'Level, Abzeichen und Banner – einmal erreicht, bleiben sie. Rahmen und Banner deines Profilbilds kommen mit deiner Stufe.', ['Profilbild oben rechts → unter „Spiel“ „Level“ oder „Trophäen“ antippen.', 'Beides steht auf einer Seite: oben die Road, darunter deine Trophäen.'], 'profil/road', false], // Version 67: eine Seite
    ['wissen', 0, 'Was ist neu', 'Nach jedem Update zeigt Dreiklang einmal das Wichtigste, das dazugekommen ist – passend zu deinem Fokus und deinen Sportarten.', ['Das Blatt erscheint beim ersten Öffnen nach einem Update auf Heute.', 'Eine Zeile antippen: Du landest bei der neuen Funktion.', 'Zum Nachlesen: Profilbild oben rechts → „Was ist neu“ – dort steht jede Version.'], 'wissen/neu', false], // Version 64
    ['heute', 0, 'Einheiten von heute', 'Sobald die Uhr eine Einheit liefert, steht sie in der Karte „Heute“: Sportart, Uhrzeit, Dauer, Strecke, Belastung, die Einheit als Wellenform, ein Befund – „Genau wie geplant“, „Härter als geplant“ oder „Zusätzlich zum Plan“ – und darunter ein Satz Analyse.', ['Einheit machen, Uhr synchronisieren, Dreiklang öffnen.', 'Kachel antippen für die ganze Analyse.'], 'heute', false],
    ['heute', 0, 'Analyse einer Einheit', 'Oben das Urteil, die ganze Einheit als Bild und vier Zahlen. Darunter Kapitel: Überblick (richtig ausgeführt, was es gebracht hat, ob du besser wirst, wie es weitergeht), Intervalle, Verlauf, Wirkung, Vergleich und Technik.', ['Heute → Karte „Heute“ → Kachel antippen.', 'Mit dem Finger über das Bild fahren: Tempo oder Watt und Puls an dieser Stelle.', 'Ein Kapitel antippen – die Leiste bleibt beim Scrollen stehen.'], 'heute', false],
    ['training', 0, 'Intervalle auswerten', 'Nach jeder Einheit mit Intervallen oder Tempoblöcken: jede Wiederholung einzeln gegen dein Ziel, wie gleichmäßig du warst, wie viel harte Zeit zusammenkam, was mit deiner VO2max passiert und wie du dich gegen dieselben Intervalle der letzten Monate entwickelt hast.', ['In der Analyse das Kapitel „Intervalle“ antippen.', 'Ein Intervall antippen: Anfang, Mitte, Ende, Technik und wie schnell der Puls danach fiel.', 'Das Ziel kommt vom Workout deiner Uhr, sonst aus deinem Plan. Erkannt werden sie auch ohne Workout, zum Beispiel aus Zwift.'], 'training/buch', true],
    ['training', 1, 'Verlauf erkunden', 'Jede Lauf- und Radeinheit in Stücken: die erkannten Abschnitte und Intervalle, jeder Kilometer, jeder Anstieg – oder ein Bereich, den du selbst wählst. Zu jedem Stück Tempo oder Watt, Puls, Schrittfrequenz, Bodenkontakt und Höhenmeter. Darunter die Karte „Erkenntnisse“: was die Zahlen zeigen, mit einem Tipp fürs nächste Mal.', ['In der Analyse einer Einheit das Kapitel „Verlauf“.', 'Oben den Messwert wählen, darunter die Ansicht: Abschnitte, Kilometer, Anstiege oder Eigener Bereich.', 'Eigener Bereich: im Diagramm ziehen oder einen Vorschlag antippen, zum Beispiel „Letzte 5 km“.'], 'training/buch', true],
    ['training', 0, 'Fazit einer Einheit', 'Im Überblick jeder Analyse: was du richtig gemacht hast, was nicht rund lief und was die Einheit für dein Rennen bringt. Ein Tipp auf einen Punkt zeigt den Grund und was du nächstes Mal änderst oder beibehältst.', ['Training → „Einheiten“ → Einheit antippen.', '„Im Verlauf zeigen“ springt an die Stelle der Einheit, um die es geht.', 'Nach langen Einheiten die Kohlenhydrate direkt im Fazit eintragen.'], 'training/buch', false],
    ['training', 1, 'Trainingseffekt lesen', 'Was eine 3,1 bedeutet: die Stufe, die Lage darin, Garmins eigene Meldung, der übliche Rahmen für diese Art Einheit und wie sich deine Einheiten der letzten zwölf Wochen verteilen.', ['In der Analyse das Kapitel „Wirkung“, Karte „Trainingseffekt deiner Uhr“.', '„Genauer ansehen“: Der Punkt auf der Skala zeigt den Wert, das getönte Feld die Stufe.', 'Ein Zehntel mehr oder weniger ändert nichts – die Stufe zählt.'], 'training/buch', false],
    ['training', 1, 'Bedingungen: Uhrzeit, Ort, Wetter', 'Wann und wo die Einheit war – und, wenn du es einschaltest, das Wetter vor Ort: Temperatur, Wind auf deiner Strecke, Regen und was sie Tempo oder Zeit gekostet haben.', ['In der Analyse das Kapitel „Verlauf“, ganz unten.', '„Wetter einschalten“ antippen: Die App fragt den Wetterdienst Open-Meteo mit dem grob gerundeten Startpunkt.', 'Ausschalten geht in derselben Karte – das löscht die gespeicherten Wetterdaten.'], 'training/buch', false],
    ['training', 0, 'Trainingsbuch', 'Alle deine Einheiten mit Analyse: die Wochen als Punkte (je größer, desto härter; offene Ringe = ausgefallen), Summen gegen den Zeitraum davor, die Entwicklung deiner Effizienz, Höhepunkte und die Liste nach Wochen und Tagen – mit Suche.', ['Training → „Einheiten“.', 'Einheit antippen: volle Analyse mit Vergleich zu ähnlichen Einheiten und „Was danach kam“ (HRV, Ruhepuls, Schlaf am Morgen danach).'], 'training/buch', false],
    ['heute', 0, 'Körper-Check am Abend', 'Abends steht auf Heute die Zeile „Körper-Check“, unter deiner Woche: antippen, dann zeigen, wo es zwickt, oder „Heute alles gut“ – 20 Sekunden. Daraus entstehen Plan und Relief-Routine; unter Training → „Regeneration“ siehst du den Verlauf. Die Abend-Erinnerung als Mitteilung schaltest du unter Mitteilungen ein.', ['Abends auf Heute „Körper-Check“ antippen, oben den Zustand wählen (zum Beispiel Muskelkater), dann jede Stelle antippen – mehrere gehen, ein zweiter Tipp nimmt sie weg. Oder „Heute alles gut“.', '„Relief-Routine“ startet den Timer, „Plan ansehen“ zeigt alle Methoden.', 'Erinnerung: Profilbild → Mitteilungen → Abend-Erinnerung.'], 'heute', false], // Version 24
    ['training', 1, 'Einheit bearbeiten', 'Jede Ausdauer-Einheit im Plan lässt sich Block für Block ändern: Trainingsart, Wiederholungen, Strecke oder Zeit, Intensität, eigene Zielwerte (Pace, Watt, % der FTP, Puls, CSS), Pausen, Serien, Übungen und Hilfsmittel. Dauer, Belastung und Woche rechnen mit.', ['Im Plan die Einheit antippen → „Bearbeiten“.', 'Block antippen, Werte ändern. „Umfang“ und „Tempo“ ändern alle Blöcke auf einmal.', '„Mehr“: als Vorlage sichern, drucken, Zwift, zurück zum Plan.'], 'training/plan', false], // Version 70
    ['training', 1, 'Einheit drucken', 'Ein Blatt DIN A4 mit allen Blöcken, Pausen und Zielwerten, beim Schwimmen dazu Bahnen, Abgangszeiten und die Anleitung zu jeder Übung.', ['Einheit antippen → „Drucken“.', 'Schwimmen: 25- oder 50-m-Bahn wählen.', 'Auf dem iPhone „Als PDF“ → Teilen → Drucken.'], 'training/plan', false], // Version 70
    ['training', 1, 'Regeneration', 'Körper-Diagramm: Stelle antippen, Zustand wählen (Muskelkater, verspannt, müde, Reizung, Krampf) – du bekommst Rollen, Dehnen, Massagepistole, Übungen, Wärme oder Kälte mit Anleitung, Grenzen und Studie, dazu eine Routine mit Timer. Markierte Stellen bleiben als Verlauf.', ['Training → „Regeneration“.', 'Oben den Zustand wählen, dann alle Stellen antippen, die sich so anfühlen – Zustand wechseln und weiter antippen.', '„Routine starten“.'], 'training/regeneration', false],
    ['wissen', 1, 'Quellenregister', 'Jede Studie, Leitlinie und jedes Regelwerk, auf das sich Dreiklang beruft – alphabetisch, mit Link zur Suche.', ['Profilbild oben rechts → „Quellenregister“.', 'Auch am Ende von „So rechnet Dreiklang“.'], 'wissen/quellen', false],

    ['profil', 0, 'Name & Foto', 'Wie du in Dreiklang erscheinst: dein Name und dein Bild oben rechts – Foto oder Initialen. Rahmen und Banner kommen automatisch mit deiner Stufe.', ['Profilbild oben rechts → „Name & Foto“.'], 'profil/avatar', false], // Version 67
    ['profil', 0, 'Darstellung', 'Hell, dunkel oder wie dein Gerät – dazu sechs Stile, Farben und ein Bild.', ['Profilbild oben rechts → „Darstellung“.', 'Unter „Stil, Farben und Bild“: iPhone, Glass (dein Ort als Bild hinter allem), Calm, Editorial, Night oder Kinetic, eine oder zwei Farben, bei Glass dein Ort oder dein eigenes Foto (bleibt auf dem Gerät).'], 'profil/darstellung', false],
    ['profil', 0, 'Dein Jahr 2027', 'Ein Gespräch über dein Jahr: erst deine Daten und ein Lagebild in sechs Zeilen, dann höchstens 12 Fragen – eine nach der anderen, jede aus deinen Daten.', ['Profilbild oben rechts → „Dein Jahr 2027“.', 'Antworten antippen oder in eigenen Worten schreiben – „Weiter“ speichert, „Überspringen“ lässt aus.', 'Am Ende steht, was gespeichert ist.'], 'profil/jahr', false],
    ['profil', 0, 'Was Dreiklang über dich weiß', 'Deine Ziele, deine Regeln und die Werte, mit denen Dreiklang rechnet – jeweils mit Herkunft. Was du in eigenen Worten gesagt hast, kannst du löschen.', ['Profilbild oben rechts → „Was Dreiklang über dich weiß“.', 'Unter „In deinen Worten“ eine Notiz dazuschreiben oder mit dem Kreuz löschen.'], 'profil/gedaechtnis', false],
    ['profil', 1, 'Datenquellen', 'Welche Quelle verbunden ist, wie frisch sie ist und wie weit sie zurückreicht – und welches Gerät neben deinen Daten steht („Garmin Forerunner 965“).', ['Profilbild oben rechts → „Datenquellen“.', 'Nennt Garmin deine Geräte nicht, trägst du sie hier ein.'], 'profil/daten', false],
    ['heute', 0, 'Heute abhaken', 'Deine Tages-Checkliste: bis zu acht Punkte. Training laut Plan, Eiweißziel, Check-in, Schritte und Trinken haken sich selbst ab, den Rest tippst du an.', ['Punkte wählst du im Gespräch „Dein Jahr 2027“ (Frage 8) – oder unten in der Karte „Punkte ändern“.'], 'heute', false],
    ['heute', 0, 'Letzte Einheit mit Strecke', 'Deine letzte Einheit mit Dauer, Strecke und Puls, draußen mit der Runde als Linie – an beiden Enden 500 m kürzer, damit dein Zuhause nicht darauf liegt.', ['Auf Heute unter „Diese Woche“.', 'Ein Tipp öffnet die Analyse, dort steht die Strecke größer mit Kilometern.'], 'heute', false],
    ['gesundheit', 0, 'Ernährung', 'Eiweiß, Kohlenhydrate und Fett von heute gegen deine Ziele, Mahlzeiten eintragen und das Eiweiß der letzten 7 Tage.', ['Gesundheit → „Ernährung“.', 'Unter „Mahlzeit eintragen“ Name und Gramm – oder in Garmin Connect protokollieren, das kommt von selbst.'], 'gesundheit/ernaehrung', false],
    ['rennen', 0, 'Rennplan', 'Alle Rennen auf einer Linie mit den Phasen bis zum Hauptrennen, deine Woche aus dem Plan und deine Zonen für Puls, Leistung, Tempo und Schwimmen.', ['Training → „Rennen“ → „Rennplan“.'], 'rennen/plan', false],
    ['profil', 0, 'Bedienungshilfen', 'Größere Schrift und weniger Text – zum Beispiel „Groß und einfach“.', ['Profilbild oben rechts → „Bedienungshilfen“.', 'Ansicht wählen; bei größerer Schrift gibt es „Groß“ und „Sehr groß“.'], 'profil/bedienung', false],
    ['profil', 0, 'Schlaf & Abend', 'Deine eigene Bett- und Schlafenszeit – danach richten sich Abend und Tagesabschluss. Dazu wichtige Termine: Dreiklang plant die Woche davor – Schlaf, Aufstehzeit, Training.', ['Profilbild oben rechts → „Schlaf & Abend“.', '„Selbst festlegen“, Zeiten eintragen und „Speichern“.', 'Darunter „Wichtiger Termin“: was ansteht, Datum und Beginn. Eine Woche vorher steht der Fahrplan auf Heute.'], 'profil/abend', false], // Version 67: Termine (vorher auf „Dein Tag“)
    ['profil', 0, 'Deine Daten', 'Alles herunterladen oder dein Konto mit allen Daten löschen.', ['Profilbild oben rechts → „Konto & Datenschutz“.'], 'profil/konto', false],
    ['profil', 1, 'Teilen', 'Dreiklang mit Freunden teilen – jede Person nutzt ihr eigenes Konto.', ['Profilbild oben rechts → „Teilen“.'], 'profil/teilen', false],
    // Version 13
    ['start', 0, 'Geführte Tour', 'Die App mit Beispieldaten kennenlernen – je nach Erfahrung in Alltagssprache oder mit Formeln. Es wird nichts gespeichert.', ['Profilbild oben rechts → „Tutorial“ → „Tour starten“.', 'Wählen, wie gut du dich mit Training auskennst.', 'Mit „Weiter“ über die Seiten – „Beenden“ führt zurück zu deinen Daten.'], 'tour', false],
    ['start', 0, 'Ohne Netz eintragen', 'Im Funkloch? Check-in, Sätze und Notizen warten auf dem Gerät und gehen raus, sobald du wieder Netz hast.', ['Einfach wie immer eintragen.', 'Auf Heute steht unter dem Datum dann „1 Änderung wartet“ – sie wird automatisch gesendet.'], null, false],
    ['heute', 0, 'Heute angepasst', 'Ist dein Tune gelb oder rot, wird nur die heutige Einheit leichter – konkret: weniger Intervalle oder kurz und locker.', ['Auf Heute steht bei der Einheit „Heute angepasst“ mit allen Änderungen.', '„Original zeigen“ stellt die geplante Einheit wieder her.'], 'heute', true],
    ['heute', 1, 'Überlastungs-Wächter', 'Fällt dein Tune drei Tage in Folge, während die Last hoch ist, schlägt Dreiklang einen Entlastungstag vor.', ['Der Hinweis erscheint oben auf Heute.', '„Heute entlasten“ oder „Morgen entlasten“ – im Plan steht dann höchstens 30 min locker.'], 'heute', true],
    ['training', 0, 'Sportart ändern', 'Diese Woche kein Rad oder das Bad hat zu? Tausch die Sportart einer Einheit – oder aller dieser Sportart in der Woche. Der Rest des Plans bleibt.', ['Im Plan die Einheit antippen.', '„Sportart ändern“ wählen, dann was stattdessen – oder frei.', 'Bei „Nur diese Einheit“ stellst du die neue Einheit gleich ein: die Länge, bei Kraft auch Schwerpunkt und Übungen.', '„Nur diese Einheit“ oder „Alle dieser Woche“, dann „Ändern“.'], 'training/plan', false],
    ['training', 0, 'Eigene Einheiten', 'Spontan im Gym, beim Tennis oder Wandern? Trag es in den Plan ein – es zählt in Woche, Belastung und Form.', ['Training → „Trainingsplan“.', 'Unter der Woche „Einheit hinzufügen“ antippen.', 'Tag, Sportart, wie hart und wie lange wählen – bei Bedarf „Schon erledigt“.'], 'training/plan', false],
    ['training', 1, 'Deine Werte am Renntag', 'FTP, Schwellentempo, CSS und VO2max als Spanne bis zum Rennen – gerechnet mit den Stunden deines Plans, im Profi-Modus also mit mehr Zuwachs. Dazu Fitness und Form am Renntag und die passende Zielzeit. Nach jedem Test siehst du, ob du auf Kurs bist.', ['Training → „Trainingsplan“.', 'Unter der Woche steht „Deine Werte am Renntag“.', 'Nach einem Test die neuen Werte im Profil eintragen – die Prognose ordnet sie ein.'], 'training/plan', false],
    ['training', 1, 'Was wäre, wenn …?', 'Eine Einheit verschieben und sehen, wie frisch du am Wochenende wärst – und wie sich die Woche neu ordnet.', ['Training → „Trainingsplan“.', 'Unter der Woche „Was wäre, wenn …?“ antippen.', 'Einheit wählen, den Regler auf einen anderen Tag ziehen, dann „So verschieben“.'], 'training/plan', false],
    ['training', 1, 'Doppeltage & Bein-Hinweise', 'Zwei Einheiten an einem Tag oder ein harter Lauf direkt nach dem Beintag? Der Plan sagt, worauf du achten solltest.', ['Hinweise stehen im Plan direkt unter dem Tag.', 'Das Etikett „24 h nach Beintag“ heißt: Kraft lieber auf einen anderen Tag legen.'], 'training/plan', false],
    ['training', 1, 'Gym: Rekord-Radar & Verlauf', 'Schon beim Eintippen siehst du, ob der Satz ein neuer Rekord wäre – aufgeklappt zeigt jede Übung ihren Verlauf.', ['Training → „Gym“ → Workout.', 'Gewicht und Wiederholungen eintragen – darunter steht zum Beispiel „Noch 1 Wiederholung bis zum Rekord“.', 'Übung aufklappen: Maximum und Volumen der letzten Wochen.'], 'training/gym/workout', false],
    ['training', 2, 'Beine gegen Kreislauf', 'Zeigt getrennt, was Beine und Sehnen tragen und was dein Kreislauf leistet – wichtig, wenn du mehr läufst.', ['Training → „Fitness & Form“ → „Belastungssprünge“.', 'Bei „Beine gegen Kreislauf“: über 1,3 heißt aufpassen, über 1,5 ist ein Sprung.'], 'training/form', true],
    ['rennen', 2, 'Renn-Zeitachse', 'Mit dem Finger über dein Rennen fahren: Splits, Verpflegung und wann die Speicher knapp werden.', ['Training → „Rennen“ → „Renntag“.', 'Unter der Race Card über die Zeitachse fahren.'], 'rennen/renntag', false],
    ['training', 1, 'Rückblick als Poster', 'Dein Monat oder Jahr als ruhiges Bild im Hochformat – zum Teilen als Story.', ['Training → „Deine Entwicklung“ → ganz unten „Monatsrückblick ansehen“.', 'Unten „Als Poster“, dann „Teilen“ oder „Bild speichern“.'], 'training/entwicklung', false],
    ['profil', 1, 'Schwellen mit Datum', 'Neue FTP oder CSS gelten ab einem Datum – alte Einheiten behalten ihre Werte von damals.', ['Profilbild oben rechts → „Athletenprofil“.', 'Werte ändern, darunter „Neue Schwellen gelten ab“ wählen und speichern.'], 'profil/athlet', false],
    ['heute', 0, 'Wochenrückblick', 'Was letzte Woche war – und höchstens drei Dinge, die sich in der neuen Woche ändern, jedes mit Grund. Darunter die Woche in Zahlen und was im Plan steht.', ['Sonntags ab 17 Uhr, montags und dienstags steht die Karte auf Heute – sonst Training → „Wochenrückblick“.', 'Oben die Änderungen: „Übernehmen“ setzt sie mit einem Tipp in deinen Plan (mit Rückfrage und „Rückgängig“), „Details“ führt dorthin, wo du mehr siehst.', 'Sonntags zeigt er die laufende Woche, ab Montag die letzte.'], 'heute/woche', false], // Version 67: statt des Berichts für Woche und Monat
    ['heute', 1, 'Warum dieser Tune?', 'Jeder Messwert zeigt seine Tune-Punkte, und die Rechnung geht genau auf – auch wenn eine Grenze den Wert deckelt. Darunter steht, wie sicher der Wert ist und was fehlt.', ['Auf Heute den Tune antippen → „Warum dieser Wert?“.', 'Fehlt ein Wert, steht dort, zwischen welchen Zahlen Tune läge.', 'Profilbild oben rechts → „Garmin & Daten“ zeigt die Datenqualität je Messwert.'], 'heute/tagesform', false], // Version 29
    // Version 59: Coach – erst für dich als Athlet, dann für deinen Coach
    ['coach', 0, 'Deinen Coach einladen', 'Dein Trainer sieht deine Daten in seiner eigenen Coach-Ansicht und schickt dir Tipps – du bestimmst, was er sieht.', ['Profilbild oben rechts → „Coach“.', 'Unter „Coach einladen“ wählen, was er sehen darf: Erholung, Training, Plan & Rennen – Körper & Ernährung nur, wenn du willst.', '„Einladungscode erstellen“ antippen und den Code teilen. Er gilt 7 Tage und nur einmal.', 'Dein Coach meldet sich mit seinem eigenen Konto an – dein Passwort bleibt bei dir.'], 'profil/coach', false],
    ['coach', 0, 'Was dein Coach sieht – und was nicht', 'Er sieht nur die Bereiche, die du freigibst, und ändert nichts an deinem Plan oder deinen Daten.', ['Unter „Coach“ steht, wann er zuletzt reingeschaut hat.', 'Jeden Bereich mit einem Schalter freigeben oder zurücknehmen – das gilt sofort.', '„Zugriff beenden“ trennt die Verbindung ganz.', 'Immer dabei ist dein Athletenprofil (Schwellen, Zonen, Ziele) – ohne es lässt sich nichts auswerten.'], 'profil/coach', false],
    ['coach', 0, 'Tipps von deinem Coach', 'Neue Tipps stehen oben auf Heute – lesen, antworten, fertig.', ['Auf Heute erscheint die Karte „Neuer Tipp von deinem Coach“.', '„Gelesen“ oder „Antworten“ antippen – dein Coach sieht beides.', 'Alle Tipps findest du unter Profil → „Coach“.', 'Mit eingeschalteten Mitteilungen meldet sich Dreiklang, sobald ein Tipp kommt.'], 'profil/coach', false],
    ['coach', 0, 'Als Coach anmelden', 'Für Trainer: Mit deinem eigenen Konto siehst du die Daten deiner Athleten – nur ansehen.', ['Beim Anmelden oben „Ich bin: Coach“ wählen.', 'Neu hier? „Konto erstellen“, Coach wählen und den Code deines Athleten eintragen – auch wenn diese Seite sonst nur mit Einladung offen ist.', 'Bestätigen, dass du die Daten nur für das Coaching nutzt.', 'Dein Name ist freiwillig – er steht bei deinen Tipps. Ändern kannst du ihn im Profil.', 'Schon angemeldet? Profil → „Coach“ → „Coach-Ansicht öffnen“.'], 'coach', false],
    ['coach', 0, 'Der Überblick', 'Alles über deinen Athleten auf einer Seite: Tune, was dir auffallen sollte, die Woche, Einheiten, Belastung, Erholung, Intensität und das nächste Rennen.', ['Bereich „Überblick“.', 'Unter „Fällt dir auf“ stehen Hinweise mit Zahlen – Schlafschuld, rote Tage, Belastungsspitzen, Schmerzen im Check-in.', 'Jeder Hinweis hat „Tipp schreiben“ mit einem Vorschlag zum Anpassen.', 'Training und Gesundheit zeigen die Seiten deines Athleten – so wie bei ihm, nur zum Ansehen. Rennen liegt unter Training.'], 'coach', false],
    ['coach', 0, 'Tipps schreiben', 'Kurz und konkret – dein Athlet liest den Tipp oben auf Heute und kann antworten.', ['Bereich „Tipps“ – oder bei einem Hinweis, einer Einheit oder der Woche „Tipp schreiben“.', 'Art wählen (Training, Erholung, Rennen, Technik), schreiben, „Senden“.', 'In der Liste siehst du, wann er gelesen hat, und seine Antwort.', '„Zurücknehmen“ löscht einen Tipp wieder.'], 'tipps', false],
    ['coach', 1, 'Mehrere Athleten', 'Jeder Athlet lädt dich mit seinem eigenen Code ein – oben in der Leiste wechselst du zwischen ihnen.', ['Oben in der Leiste auf den Pfeil neben dem Namen tippen – oder Profilbild oben rechts → „Deine Athleten“.', 'Die Liste zeigt je Athlet Tune, Hinweise, Woche, nächstes Rennen und neue Antworten.', 'Unten den Code eines weiteren Athleten eintragen.', '„Betreuung beenden“ löst die Verbindung.'], 'coach/athleten', false],
    ['coach', 1, 'Zwischen Coach und Athlet wechseln', 'Du trainierst selbst? Dann wechselst du zwischen deinen Athleten und deinem eigenen Training.', ['In der Coach-Ansicht: Profilbild oben rechts → „Zu deinem eigenen Training“.', 'Zurück: Profil → „Coach“ → „Coach-Ansicht öffnen“.', 'Dreiklang merkt sich die Ansicht auch beim nächsten Start.'], 'profil/coach', false],
    // Version 63: Zyklus und Partner
    ['gesundheit', 0, 'Zyklus', 'Zyklustag, die nächste Periode als Spanne und dein Muster – und was das für Tune und Training heißt.', ['Gesundheit → „Zyklus“.', 'Den ersten Tag deiner letzten Periode eintragen – danach genügt „Periode hat heute begonnen“.', 'Blutung und Beschwerden mit einem Tipp eintragen; jeder weitere Tipp geht eine Stufe höher.', 'Die Phasen sind aus dem Kalender geschätzt – zur Verhütung taugt das nicht.'], 'gesundheit/zyklus', false],
    ['gesundheit', 1, 'Zyklus in Tune und Plan', 'Tune misst jede Nacht an dem, was in ihrer Zyklushälfte bei dir normal ist. Starke Beschwerden machen die Einheit von heute leichter.', ['Gesundheit → „Zyklus“ → „Dein Zyklus und deine Werte“: ab zwei Zyklen steht dort deine eigene Kurve.', '„Tune an den Zyklus anpassen“ und „Im Plan berücksichtigen“ lassen sich einzeln abschalten.', 'Mit Pille, Ring oder Hormonspirale unter „Einstellungen“ auf „Hormonelle Verhütung“ stellen.'], 'gesundheit/zyklus', false],
    ['profil', 0, 'Partner', 'Zeigt einander, wie es euch geht: Tune, Aktivitäten und – wenn du willst – Schlaf und Zyklus. Du bestimmst, was.', ['Profilbild oben rechts → „Partner“.', 'Wählen, was du zeigst, und „Einladungscode erstellen“ – oder den Code deines Partners eingeben.', 'Zu einer Aktivität oder zum Tag ein Herz schicken oder ein paar Worte schreiben.', 'Ganz oben auf Heute siehst du klein, wie es deinen Partnern geht – eine rote Zahl heißt: etwas ist für dich angekommen. Ein Tipp öffnet die Person.'], 'profil/partner', false], // Version 68: Leiste ganz oben
  ];

  function stufeStandard() {
    const a = athlet(), w = a.wissen, m = window.tfAlltag && tfAlltag.modus ? tfAlltag.modus() : null;
    if (w === 'profi' || m === 'performance') return 2;
    if (w === 'einsteiger' || m === 'alltag') return 0;
    return 1;
  }
  let stufe = null;
  function oeffne(ziel) {
    if (!ziel) return;
    if (ziel === 'tour') { tour(); return; } // Version 16
    if (ziel === 'pause') { if (window.tfTageslauf && tfTageslauf.pauseBlatt) tfTageslauf.pauseBlatt(); return; }
    if (ziel === 'kalender') { if (window.tfPlan && tfPlan.hat && tfPlan.hat() && tfPlan.kalender) { tfPlan.kalender(); return; } T.geh('training/plan'); return; }
    if (T.rolleErlaubt && !T.rolleErlaubt(ziel)) { T.geh(window.tfCoach && window.tfCoach.an() ? 'coach' : 'profil/coach'); return; } // Version 59: eine Seite der anderen Ansicht – dorthin, wo man wechselt
    T.geh(ziel);
  }

  /* ---------- Seite „Tutorial“ ---------- */
  function render() {
    const box = $('#tutorial-box'); if (!box) return;
    if (stufe == null) stufe = stufeStandard();
    const ohne = T.ohne ? T.ohne() : false;
    const kopf = el('article', { class: 'tf-card tf-held tf-buehne tf-b-plan tf-tut-kopf' },
      el('h2', { class: 'tf-held-t', text: 'Geführte Tour' }),
      el('p', { class: 'tf-held-f', text: 'Mit Beispieldaten über die echten Seiten – je nach Erfahrung in Alltagssprache oder mit Formeln. Deine eigenen Daten bleiben, wie sie sind. Darunter steht jede Funktion einzeln.' }));
    const los = el('button', { type: 'button', class: 'tf-btn tf-held-los' }, svgIco('i-play'), ' Tour starten');
    los.addEventListener('click', tour);
    kopf.appendChild(el('div', { class: 'tf-held-k' }, los));
    const sg = el('div', { class: 'tf-seg tf-tut-stufe', role: 'group', 'aria-label': 'Wie ambitioniert trainierst du?' });
    STUFEN.forEach(([v, t]) => { const b = el('button', { type: 'button', 'aria-pressed': String(stufe === v) }, t); b.addEventListener('click', () => { stufe = v; render(); }); sg.appendChild(b); });
    // Version 63: Wer im Profil „männlich“ angegeben und kein Zyklus-Tracking hat, sieht die Zyklus-Funktionen hier nicht (wie im Bereich Gesundheit)
    const ohneZyklus = athlet().geschlecht === 'm' && !(window.tfGesund && window.tfGesund.zyklusHeute && window.tfGesund.zyklusHeute());
    const FF = ohneZyklus ? F.filter((f) => f[5] !== 'gesundheit/zyklus') : F;
    const frag = [kopf, el('div', { class: 'tf-field tf-tut-filter' }, el('span', { text: 'Zeig mir die Funktionen für' }), sg, el('small', { class: 'tf-ich-hint', text: STUFEN[stufe][2] + ' · ' + FF.filter((f) => f[1] <= stufe).length + ' von ' + FF.length + ' Funktionen' }))];
    const coachZuerst = window.tfCoach && window.tfCoach.an(); // Version 59: in der Coach-Ansicht steht „Coach“ oben
    (coachZuerst ? BEREICHE.filter((b) => b[0] === 'coach').concat(BEREICHE.filter((b) => b[0] !== 'coach')) : BEREICHE).forEach(([id, name, icon]) => {
      const L = FF.filter((f) => f[0] === id && f[1] <= stufe); if (!L.length) return;
      frag.push(el('h2', { class: 'tf-hub-sek', id: 'tut-' + id }, name, el('small', { text: L.length === 1 ? '1 Funktion' : L.length + ' Funktionen' })));
      frag.push(el('div', { class: 'tf-faqs tf-tut-liste' }, ...L.map(([, st, titel, kurz, schritte, ziel, garmin]) => {
        const d = el('details', { class: 'tf-faq tf-tut' });
        d.appendChild(el('summary', null, el('span', { class: 'tf-tut-s' }, svgIco(icon), el('span', null, el('b', { text: titel }), el('small', { text: kurz }))), svgIco('i-chev')));
        const body = el('div', { class: 'tf-faq-a' }, el('p', { class: 'tf-tut-h', text: 'So geht’s' }), el('ol', { class: 'tf-w-liste tf-tut-schritte' }, ...schritte.map((t) => el('li', { text: t }))));
        const fuss = el('div', { class: 'tf-form-actions tf-tut-fuss' });
        if (ziel) { const b = el('button', { type: 'button', class: 'tf-btn tf-btn-primary tf-btn-klein' }, 'Hinbringen'); b.addEventListener('click', () => oeffne(ziel)); fuss.appendChild(b); }
        const tags = [st === 1 ? 'ab Fortgeschritten' : st === 2 ? 'für Leistung' : null, garmin ? (ohne ? 'braucht Garmin' : 'mit Garmin') : null].filter(Boolean);
        if (tags.length) fuss.appendChild(el('small', { class: 'tf-tut-tag', text: tags.join(' · ') }));
        body.appendChild(fuss);
        d.appendChild(body);
        return d;
      })));
    });
    frag.push(el('div', { class: 'tf-links', style: 'margin-top:18px' }, T.ui.zeile('wissen/methodik', 'So rechnet Dreiklang', 'i-book', 'gold', 'Jede Kennzahl mit Formel, Deutung und Studie')));
    box.replaceChildren(el('div', { class: 'tf-hub tf-tut-seite' }, ...frag));
  }

  /* ---------- Version 16: Die Tour läuft im Beispielmodus über die echten Seiten (tour.js) ---------- */
  function tour() {
    schreiben({ gesehen: new Date().toISOString().slice(0, 10) });
    if (window.tfTour && window.tfTour.frage) window.tfTour.frage();
  }

  /* ---------- Heute: ab 60 Jahren einmal die Tour vorschlagen ---------- */
  function alter() { const g = +athlet().geburtsjahr; return g > 1900 ? new Date().getFullYear() - g : null; }
  function vorschlag() {
    const box = $('#home-tutorial'); if (!box) return;
    const st = lesen(), a = alter();
    if (a == null || a < ALTER_TOUR || st.gesehen || st.weg) { box.replaceChildren(); return; }
    const los = el('button', { type: 'button', class: 'tf-btn tf-held-los' }, svgIco('i-play'), ' Tour starten');
    los.addEventListener('click', tour);
    const spaeter = el('button', { type: 'button', class: 'tf-btn tf-held-det' }, 'Nein, danke');
    spaeter.addEventListener('click', () => { schreiben({ weg: new Date().toISOString().slice(0, 10) }); box.replaceChildren(); });
    box.replaceChildren(el('article', { class: 'tf-card tf-held tf-buehne tf-b-flieder', id: 'karte-tutorial' },
      el('h2', { class: 'tf-held-t', text: 'In ein paar Minuten erklärt' }),
      el('p', { class: 'tf-held-f', text: 'Wir zeigen dir Schritt für Schritt, was die App kann – mit Beispieldaten, in Ruhe und in einfachen Worten. Du findest die Tour später jederzeit hinter deinem Profilbild unter „Tutorial“.' }),
      el('div', { class: 'tf-held-k' }, los, spaeter)));
  }

  // „So rechnet Dreiklang“: oben ein Weg zu den Funktionen
  function methodikLink() {
    const box = $('#methodik-tutorial'); if (!box || box.childElementCount) return;
    box.appendChild(T.ui.zeile('wissen/tutorial', 'Tutorial: jede Funktion erklärt', 'i-question', 'blue', 'Was die App kann und wie du es nutzt – nach Anspruch sortiert'));
  }

  /* ---------- Version 64: Was ist neu – Blatt nach dem Update, Seite zum Nachlesen ---------- */
  const app = () => (window.dash && window.dash.app) || null;
  // Was zu dieser Person passt: Fokus der App, Sportarten – und der Zyklus nur dort, wo ihn auch der Bereich Gesundheit zeigt
  const neuKontext = () => ({ fokus: window.tfAlltag && tfAlltag.modus ? tfAlltag.modus() : 'performance', sport: T.sportarten ? T.sportarten() : [], zyklus: !(athlet().geschlecht === 'm' && !(window.tfGesund && window.tfGesund.zyklusHeute && window.tfGesund.zyklusHeute())) });
  const neuSchluessel = () => { const a = app(), uid = a ? a.konto().uid : null; return uid ? 'tf:neu:' + uid : null; };
  function neuGeraet() { const k = neuSchluessel(); if (!k) return null; try { return +localStorage.getItem(k) || null; } catch (e) { return null; } }
  // Diesen Stand merken: auf dem Gerät sofort, im Konto für alle Geräte
  function neuMerken() {
    const a = app(), k = neuSchluessel(); if (!a || !k) return;
    try { localStorage.setItem(k, String(NEU_STAND)); } catch (e) { /* nur Komfort */ }
    const r = a.state.rechner || {};
    if (r.neu && +r.neu.v >= NEU_STAND) return;
    a.setRechner(Object.assign({}, r, { neu: { v: NEU_STAND } }));
    a.api('POST', '/api/rechner', { neu: { v: NEU_STAND } }).catch(() => { /* ohne Netz merkt es sich das Gerät */ });
  }
  function neuZeile(p, danach) {
    if (!p.ziel) return el('div', { class: 'tf-zeile tf-neu-fest', 'data-neu': p.id }, el('span', { class: 'tf-zeile-ico', style: '--c:var(--tf-' + p.farbe + ')' }, svgIco(p.icon)), el('span', { class: 'tf-zeile-t' }, el('b', { text: p.titel }), el('small', { text: p.text })));
    const z = T.ui.zeile(p.ziel, p.titel, p.icon, p.farbe, p.text);
    z.setAttribute('data-neu', p.id);
    if (danach) z.addEventListener('click', danach);
    return z;
  }
  function neuBlatt(S) {
    const zu = () => { if (window.tfWissen) tfWissen.schliessen(); };
    const ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'neu-ok' }, 'Alles klar');
    ok.addEventListener('click', zu);
    const alle = el('button', { type: 'button', class: 'tf-btn tf-btn-plain', id: 'neu-alle' }, 'Alle Neuerungen');
    alle.addEventListener('click', () => { zu(); T.geh('wissen/neu'); });
    return el('div', { class: 'tf-rm tf-neu-blatt', id: 'neu-blatt' },
      el('h2', { class: 'tf-rm-t', id: 'sheet-titel', text: 'Neu in Dreiklang' }),
      el('p', { class: 'tf-rm-sub', text: 'Version ' + NEU_STAND + ' – das Wichtigste aus diesem Update' }),
      el('div', { class: 'tf-neu-liste' }, ...S.blatt.map((p) => neuZeile(p, zu))),
      el('div', { class: 'tf-form-actions' }, ok, alle));
  }
  // Nichts anderes offen? Beispielmodus, Coach-Ansicht, Anmeldung, Tour, Feiern und andere Blätter gehen vor
  function neuFrei() {
    const a = app();
    if (!a || (a.beispiel && a.beispiel()) || (a.coach && a.coach.an())) return false;
    if (document.hidden || T.route() !== 'heute' || document.body.classList.contains('tf-sheet-offen')) return false;
    return !document.querySelector('.tf-overlay:not([hidden]), .tf-tour, .tf-feier:not(.weg), .tf-aus-ov:not(.weg)');
  }
  let neuUhr = null, neuDa = null, neuVersuche = 0; // neuDa: für dieses Konto ist in dieser Sitzung entschieden
  function neuJetzt() {
    const a = app(), uid = a ? a.konto().uid : null; if (!a || !uid || neuDa === uid || !window.tfWissen || !tfWissen.blatt) return;
    if (a.state.status !== 'ok' || !a.state.frisch || (a.beispiel && a.beispiel()) || (a.coach && a.coach.an())) return; // erst, wenn der Server den Stand des Kontos bestätigt hat
    const L = neuLage({ konto: a.state.rechner && a.state.rechner.neu ? a.state.rechner.neu.v : null, geraet: neuGeraet(), angelegt: a.konto().angelegt });
    if (L.warten) return;
    if (L.frisch || L.gesehen >= NEU_STAND) { neuDa = uid; neuMerken(); return; } // neues Konto oder schon gesehen (vielleicht auf einem anderen Gerät)
    const S = neuSeit(L.gesehen, neuKontext(), 5);
    if (!S.blatt.length) { neuDa = uid; neuMerken(); return; } // nichts, was diese Person betrifft
    if (!neuFrei()) { // etwas anderes ist offen: eine Minute lang alle paar Sekunden nachsehen, danach beim nächsten Zeichnen von Heute
      if (neuVersuche++ < 24 && !neuUhr) neuUhr = setTimeout(() => { neuUhr = null; neuJetzt(); }, 2500);
      return;
    }
    neuDa = uid;
    tfWissen.blatt(neuBlatt(S));
    neuMerken();
  }
  function neuPruefen() {
    const a = app(); if (neuUhr || (neuDa && a && neuDa === a.konto().uid)) return;
    neuVersuche = 0;
    neuUhr = setTimeout(() => { neuUhr = null; neuJetzt(); }, 900); // erst die Seite, dann das Blatt
  }
  function renderNeues() {
    const box = $('#neues-box'); if (!box) return;
    const S = neuSeit(0, neuKontext(), 0), frag = [];
    if (!S.versionen.length || S.versionen[0].v !== NEU_STAND) frag.push(el('p', { class: 'tf-neu-stand', id: 'neu-stand', text: 'Du nutzt Version ' + NEU_STAND })); // die aktuelle Version brachte nichts, was dich betrifft
    S.versionen.forEach((V) => {
      frag.push(el('h2', { class: 'tf-hub-sek', id: 'neu-v' + V.v }, 'Version ' + V.v, el('small', { text: neuWann(V.wann) + (V.v === NEU_STAND ? ' · aktuell' : '') })));
      frag.push(el('div', { class: 'tf-links tf-neu-liste' }, ...V.punkte.map((p) => neuZeile(p))));
    });
    frag.push(el('p', { class: 'tf-note tf-neu-fuss', text: 'Nach einem Update zeigt Dreiklang beim ersten Öffnen einmal das Wichtigste. Hier steht alles zum Nachlesen – jede Zeile führt zur Funktion.' }));
    box.replaceChildren(el('div', { class: 'tf-hub tf-neu-seite' }, ...frag));
  }

  T.seite('tutorial', render);
  T.seite('neues', renderNeues);
  T.zusatz('heute', vorschlag);
  T.zusatz('heute', neuPruefen);
  T.zusatz('methodik', methodikLink);
  window.tfTutorial = { tour, F, BEREICHE, ALTER_TOUR, neu: { stand: NEU_STAND, liste: NEU, seit: neuSeit, lage: neuLage, zeigen: () => { const S = neuSeit(NEU_BASIS, neuKontext(), 5); if (S.blatt.length && window.tfWissen) tfWissen.blatt(neuBlatt(S)); } } };
})();
