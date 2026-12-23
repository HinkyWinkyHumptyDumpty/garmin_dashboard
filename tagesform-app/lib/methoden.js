// Herleitung jeder Kennzahl – wird auf der Seite „Methodik“ angezeigt.
const METHODEN = [
 {
  "id": "score",
  "bereich": "Erholung",
  "kennzahl": "Tune",
  "formel": "z = 0,4 · HRV + 0,2 · Ruhepuls + 0,2 · Schlafleistung + 0,2 · Befinden, jeweils als Abweichung von deiner eigenen Norm (Garmin-Werte: letzte 60 Nächte, Befinden: letzte 28 Check-ins). Ohne Check-in zählen 0,5 / 0,25 / 0,25. HRV-Anteil = 0,7 · letzte Nacht + 0,3 · 7-Tage-Schnitt; fehlt die HRV der Nacht, steht der 7-Tage-Schnitt der Nächte davor allein dafür (ab 3 Nächten, gekennzeichnet, Sicherheit höchstens mittel). Score = 100 · Φ(z / Streuung). Absolute Grenzen: Schlaf unter 65 % des Bedarfs → höchstens 66, unter 50 % → höchstens 33; erhöhte Atemfrequenz, Krankheitsgefühl oder Schmerz ab 7/10 → höchstens 33.",
  "deutung": "67–99 bereit, 34–66 moderat, 1–33 erholen. Die HRV zählt am meisten, weil sie der empfindlichste autonome Marker ist; dein Befinden ergänzt, was Sensoren nicht sehen. Chronischer Schlafmangel steckt in der Schlafschuld, nicht im Tagesscore. Tune entsteht jeden Morgen neu, sobald die Nacht bei Garmin ist – solange sie fehlt, fragt Dreiklang alle 3 Minuten nach und zeigt bis dahin den Stand von gestern.",
  "quelle": "Buchheit, Front Physiol 2014 · Bellenger et al., Sports Med 2016 · Saw et al., Br J Sports Med 2016 · Fullagar et al., Sports Med 2015 · Plews et al., Sports Med 2013"
 },
 {
  "id": "hrv",
  "bereich": "Erholung",
  "kennzahl": "HRV-Normalbereich",
  "formel": "ln(RMSSD) je Nacht. 7-Tage-Schnitt (mind. 3 Nächte) gegen deine Basis: Mittelwert ± 0,5 SD der letzten 60 gültigen Nächte, höchstens 120 Tage zurück, mind. 14 Nächte.",
  "deutung": "Liegt der 7-Tage-Schnitt unter dem Band, verarbeitest du Belastung schlechter; im Band ist alles im Rahmen. Einzelne Nächte schwanken stark und zählen deshalb weniger.",
  "quelle": "Plews et al., Sports Med 2013 · Plews et al., IJSPP 2014 · Vesterinen et al., Med Sci Sports Exerc 2016"
 },
 {
  "id": "rhr",
  "bereich": "Erholung",
  "kennzahl": "Ruhepuls-Abweichung",
  "formel": "Garmin-Ruhepuls in Nächten mit Schlafdaten gegen deine Basis (Mittelwert und Standardabweichung, 60 Nächte).",
  "deutung": "Ein Wert deutlich über der Basis kann auf Ermüdung, Hitze, Alkohol oder einen beginnenden Infekt hinweisen.",
  "quelle": "Buchheit, Front Physiol 2014 · Achten & Jeukendrup, Sports Med 2003"
 },
 {
  "id": "quadrant",
  "bereich": "Erholung",
  "kennzahl": "Autonomer Status",
  "formel": "7-Tage-Schnitt von HRV und Ruhepuls, jeweils als z-Wert gegen die Basis. Innerhalb ± 0,5 = normal.",
  "deutung": "HRV hoch + Puls niedrig: gut erholt. HRV tief + Puls hoch: Ermüdung oder Stress. Beides tief: mögliche parasympathische Sättigung bei sehr hoher Belastung.",
  "quelle": "Buchheit, Front Physiol 2014 · Le Meur et al., Med Sci Sports Exerc 2013"
 },
 {
  "id": "korridor",
  "bereich": "Erholung",
  "kennzahl": "HRV-Korridor (7 Tage)",
  "formel": "7-Tage-Schnitt der nächtlichen ln(RMSSD) gegen den Normalbereich (Mittel ± 0,5 SD der letzten 60 gültigen Nächte). Einordnung zusammen mit dem Ruhepuls (7-Tage-Schnitt als z-Wert): HRV unter dem Korridor und Puls nicht gesunken = sympathische Überlastung; HRV unter dem Korridor bei niedrigem Puls = parasympathische Sättigung; HRV über dem Korridor bei niedrigem Puls = parasympathisch erholt – bei hoher Last (ACWR über 1,3 oder Form unter −20) und sinkendem Befinden oder Form unter −25 = Verdacht auf parasympathische Hyperaktivität. Zusätzlich: Schwankung (Variationskoeffizient) der letzten 7 Nächte gegen ihren Median.",
  "deutung": "Sinkt der Wochenschnitt unter den Korridor, verarbeitet der Körper die Belastung schlechter. Ein Anstieg über den Korridor ist meist gut – unter sehr hoher Last aber kann er funktionelles Overreaching anzeigen, bei dem der Vagus „bremst“. Eine steigende Schwankung kündigt Ermüdung oft früher an als der Mittelwert.",
  "quelle": "Plews et al., Eur J Appl Physiol 2012 · Plews et al., Sports Med 2013 · Le Meur et al., Med Sci Sports Exerc 2013 · Kiviniemi et al., Eur J Appl Physiol 2007"
 },
 {
  "id": "atmung",
  "bereich": "Erholung",
  "kennzahl": "Atemfrequenz im Schlaf",
  "formel": "Abweichung von deiner Basis. Warnung ab + 1,0 Atemzüge/min und mindestens 2 Standardabweichungen.",
  "deutung": "Die nächtliche Atemfrequenz ist sehr stabil; ein Anstieg zeigt sich oft schon Tage vor Symptomen eines Infekts.",
  "quelle": "Miller et al., PLoS One 2020"
 },
 {
  "id": "schlaf",
  "bereich": "Schlaf",
  "kennzahl": "Schlafleistung & Schlafschuld",
  "formel": "Schlafleistung = Schlafdauer / Bedarf (Garmin-Schlafbedarf, sonst 8 h). Schlafschuld = Summe der Defizite der letzten 7 Nächte. Nächte unter 3 h oder über 13 h gelten als Messfehler.",
  "deutung": "Chronisch zu wenig Schlaf summiert sich zu Defiziten wie nach einer durchwachten Nacht – ohne dass man es selbst merkt.",
  "quelle": "Van Dongen et al., Sleep 2003 · Walsh et al., Br J Sports Med 2021"
 },
 {
  "id": "rhythmus",
  "bereich": "Schlaf",
  "kennzahl": "Regelmäßigkeit & Social Jetlag",
  "formel": "Standardabweichung der Einschlaf- und Aufwachzeit. Social Jetlag = Abstand der Schlafmitte am Wochenende zur Schlafmitte unter der Woche.",
  "deutung": "Ab etwa 1 h Social Jetlag lebt der Körper wie mit wöchentlichem Zeitzonenwechsel; unregelmäßiger Schlaf geht mit schlechterer Leistung einher.",
  "quelle": "Wittmann et al., Chronobiol Int 2006 · Phillips et al., Sci Rep 2017"
 },
 {
  "id": "tss",
  "bereich": "Training",
  "kennzahl": "Belastung (TSS)",
  "formel": "Rad mit Leistung: h · IF² · 100, IF = NP / FTP. Schwimmen: h · IF³ · 100, IF = Tempo / CSS-Tempo. Sonst hrTSS = TRIMP / TRIMP(1 h an der Schwelle) · 100, TRIMP = Σ Minuten · HRr · 0,64 · e^(1,92 · HRr). Kraft (seit Version 61): Stunden im Gym mit Pausen · Anstrengung (1–10) · 7,5 = Session-RPE (Anstrengung × Minuten) ÷ 8, ohne Angabe 6 von 10 – mindestens der Wert aus dem Puls. Die Zeit im Gym: von dir eingetragen, sonst aus dem Gym der App (erster bis letzter Satz, dazu Cardio), sonst die Gesamtzeit der Uhr.",
  "deutung": "100 entspricht etwa einer Stunde an der Schwelle. Unplausible Schwimmtempi (Bahnzählfehler) werden über die Herzfrequenz gerechnet. Bei Kraft zählt die Uhr in „Bewegung“ nur die Sätze – 20 Minuten Sätze in 90 Minuten Gym ergaben vorher zu wenig Belastung. Der Puls unterschätzt Krafttraining, die Session-RPE-Methode ist dafür geprüft; der Faktor 7,5 macht 60 Minuten mit 4, 6 und 8 von 10 zu den 30, 45 und 60 TSS, mit denen eigene Krafteinheiten schon immer zählen. Laufband: Die Herzfrequenz-TSS hängt nicht vom Tempo ab; Kilometer und Tempo stimmen mit der Distanz vom Display, ohne sie bleibt der Lauf aus den Tempo-Vergleichen draußen.",
  "quelle": "Allen & Coggan 2010 · Banister 1991 · Foster et al., J Strength Cond Res 2001 · Day et al., J Strength Cond Res 2004 · Sweet et al., J Strength Cond Res 2004"
 },
 {
  "id": "pmc",
  "bereich": "Training",
  "kennzahl": "Fitness, Ermüdung, Form",
  "formel": "Fitness (CTL) = exponentielles 42-Tage-Mittel der Tagesbelastung, Ermüdung (ATL) = 7-Tage-Mittel, Form (TSB) = CTL − ATL des Vortags. Rampe = Änderung der CTL in 7 Tagen. Dasselbe Modell läuft zusätzlich getrennt für Schwimmen, Rad, Laufen und Kraft – jeweils nur mit der TSS dieser Disziplin.",
  "deutung": "Vor wichtigen Rennen ist Form im Plus üblich. Eine Rampe von mehr als etwa 5–8 Punkten pro Woche ist steil, nach Pausen eher 3–5. Getrennt nach Disziplin siehst du, wo die Ermüdung entsteht: Hohe Lauf-ATL belastet vor allem Sehnen und Knochen, auch wenn die Gesamtlast normal aussieht.",
  "quelle": "Banister et al., Aust J Sports Med 1975 · Allen & Coggan 2010"
 },
 {
  "id": "acwr",
  "bereich": "Training",
  "kennzahl": "Akut-chronisch-Verhältnis",
  "formel": "Exponentielles Mittel 7 Tage geteilt durch 28 Tage (λ = 2 / (N + 1)) – für alle Sportarten zusammen und je Disziplin. Einen Wert gibt es erst ab etwa 10 TSS pro Tag im 28-Tage-Mittel (je Disziplin 4 TSS), sonst wäre das Verhältnis Zufall.",
  "deutung": "0,8–1,3 gilt als günstiger Bereich, über 1,5 als riskant. Der Zusammenhang mit Verletzungen ist wissenschaftlich umstritten – nur als grobe Orientierung.",
  "quelle": "Gabbett, Br J Sports Med 2016 · Williams et al., Br J Sports Med 2017 · Impellizzeri et al., IJSPP 2020"
 },
 {
  "id": "last_bilanz",
  "bereich": "Training",
  "kennzahl": "Interne gegen externe Last",
  "formel": "Extern (Training) = (ACWR − 1) / 0,2; als hoch gilt ACWR über 1,3 oder Form unter −25. Intern (Körper) = Mittel aus −z HRV (7 Tage), +z Ruhepuls (7 Tage) und −0,7 · z Schlaf (7 Nächte), begrenzt auf ±3. Systemisch: beides hoch (intern ab 0,6). Muskulär: nur extern hoch. Innere Last ohne Trainingsgrund: intern ab 0,75 bei normaler Last. Frisch: intern unter −0,5. Der größte Lastsprung je Disziplin zeigt, woher die Last kommt.",
  "deutung": "Dieselbe Trainingsarbeit kann den Körper sehr unterschiedlich belasten. Steigt nur die externe Last, sitzt die Ermüdung eher in Muskeln, Sehnen und Speichern – andere Disziplinen locker gehen meist. Kommt sie auch innen an (HRV runter, Puls hoch, Schlaf schlecht), ist das System müde: dann hilft nur Erholung.",
  "quelle": "Impellizzeri et al., IJSPP 2019 · Halson, Sports Med 2014 · Buchheit, Front Physiol 2014"
 },
 {
  "id": "monotonie",
  "bereich": "Training",
  "kennzahl": "Monotonie & Strain",
  "formel": "Monotonie = Ø Tagesbelastung / Standardabweichung über 7 Tage. Strain = Wochenbelastung · Monotonie.",
  "deutung": "Monotonie über 2 bei hoher Belastung ging in Studien gehäuft Infekten und Übertraining voraus – harte und leichte Tage brauchen Kontrast.",
  "quelle": "Foster, Med Sci Sports Exerc 1998"
 },
 {
  "id": "verteilung",
  "bereich": "Training",
  "kennzahl": "Intensitätsverteilung",
  "formel": "Zeit in Herzfrequenzzonen im 3-Zonen-Modell (Z1 unter VT1, Z2 zwischen VT1 und VT2, Z3 über VT2). Polarisierungs-Index PI = log10(Z1 / Z2 · Z3 · 100) mit Anteilen.",
  "deutung": "PI über 2 bei Z1 > Z3 > Z2 heißt polarisiert. Spitzenathleten trainieren rund 80 % in Z1.",
  "quelle": "Seiler, IJSPP 2010 · Stöggl & Sperlich, Front Physiol 2014 · Treff et al., Front Physiol 2019"
 },
 {
  "id": "einheiten_check",
  "bereich": "Training",
  "kennzahl": "Einheiten-Check",
  "formel": "Aus den Sekundendaten jeder Rad- und Laufeinheit ab 15 min, in 5-s-Blöcken. Zonen: Rad mit Leistung in 30-s-Mitteln (unter 76 % · 76–100 % · über 100 % FTP), sonst Puls (unter VT1 · VT1–VT2 · über VT2). Normalized Power = 4. Wurzel aus dem Mittel der 30-s-Leistung hoch 4; VI = NP / Ø-Leistung; IF = NP / FTP. Decoupling = Abfall von Leistung (bzw. Tempo) pro Herzschlag von der ersten zur zweiten Hälfte, ohne die ersten 10 min – nur für gleichmäßige Einheiten (Rad VI ≤ 1,08, Lauf geringe Tempo-Streuung) ab 70 bzw. 55 min.",
  "deutung": "Qualität: mindestens 8 % der Zeit über VT2 bzw. 8 min über FTP. Renntempo: IF im Korridor ± 0,03, VI ≤ 1,06, ab 90 min. Grauzone: mindestens 35 % zwischen den Schwellen – zu hart für Grundlage, zu locker für einen Intervallreiz. Locker: mindestens 75 % unter VT1; „mit Spitzen“, wenn trotzdem 2 min über VT2, 1 min über 120 % FTP oder 2 min schneller als VT2-Tempo anfallen. Decoupling unter 5 % heißt: Die Ausdauer trägt die Dauer.",
  "quelle": "Seiler, IJSPP 2010 · Stöggl & Sperlich, Front Physiol 2014 · Allen & Coggan 2010 · Friel, The Triathlete’s Training Bible 2016"
 },
 {
  "id": "intervalle",
  "bereich": "Training",
  "kennzahl": "Intervall-Analyse",
  "formel": "Aufbau der Reihe nach aus: dem Workout der Uhr (Originaldatei der Einheit), Runden, die klar zwischen hart und locker wechseln (Zwift, Lap-Taste), dem Verlauf selbst (Tempo steigungsbereinigt, Watt oder Bahnen) und deinem Plan: Hebt sich ein geplanter Block kaum ab, etwa Renntempo in einer langen Ausfahrt, liegen seine Zeiten auf der Aufzeichnung – aber nur, wenn die Watt oder das Tempo dort passen. Kurzes Rollen auf dem Rad (bis 14 Sekunden) trennt kein Intervall. Over-Under zählt als ein Block mit dem Mittel beider Ziele. Ziel je Satz aus dem Workout, sonst aus deinem Plan; getroffen heißt im Bereich plus Messspiel (Laufen 1 %, mindestens 2 s/km; Rad 1,5 %, mindestens 3 W; Schwimmen 1 s/100 m). Punkte 0–100: Zielbereich 40, Umfang 20, Gleichmäßigkeit 15, Einteilung (erstes gegen letztes Drittel) 15, Anfang gegen Ende im Intervall 5, Pausen 5 – hochgerechnet auf die Teile, für die es Daten gibt. Ist die Vorgabe verfehlt, sind höchstens 55 Punkte plus 45 mal der Trefferanteil möglich. Pyramiden und Leitern: jede Länge gegen ihr eigenes Ziel, für die Gleichmäßigkeit auf gleiche Länge umgerechnet (Laufen Strecke^0,06, Schwimmen Strecke^0,03, Rad Dauer^−0,07), Hügel ab 2 % Steigung auf die Ebene; Strecken unter 45 Sekunden bekommen keine Punkte, weil GPS dort zu grob misst. Art nach deiner Schwelle: Laufen ab 103 % Schwellentempo VO2max, ab 96,5 % Schwelle, ab 86 % Tempo; Rad ab 105,5 % FTP VO2max, ab 94,5 % Schwelle, ab 86 % Sweet Spot, ab 76 % Tempo; Schwimmen nach Abstand zur CSS. Zwei bis fünfeinhalb Minuten mit Pulsspitzen ab 93 % HFmax zählen als VO2max.",
  "deutung": "Harte Zeit: VO2max wirkt ab etwa 5 und stark ab 15 Minuten, Schwelle ab 10 und 20, Sweet Spot, Tempo und Renntempo ab 20 und 40. Roter Bereich: Zeit ab 90 % HFmax, nicht beim Schwimmen. Entwicklung: dieselbe Art mit halber bis doppelter Länge aus 190 Tagen, verglichen über Tempo oder Watt pro Herzschlag, ab 1,2 % Unterschied. Eine einzelne Einheit macht niemanden messbar fitter. Die Grenzen sind Regeln der App nach Studienlage.",
  "quelle": "Buchheit & Laursen, Sports Med 2013 · Wen et al., J Sci Med Sport 2019 · Seiler et al., Scand J Med Sci Sports 2013 · Riegel, Am Sci 1981 · Allen & Coggan 2010"
 },
 {
  "id": "ausdauerwert",
  "bereich": "Training",
  "kennzahl": "Ausdauerwert",
  "formel": "0,35 · Schwelle + 0,25 · Motor + 0,2 · Haltbarkeit + 0,2 · Grundlage, jeder Teil 0–100 über feste Stützpunkte. Motor: VO2max von Garmin, sonst Median der letzten 7 eigenen Schätzungen aus 90 Tagen. Schwelle: Laufen 40 %, Rad 40 % (Watt pro Kilo mit Referenzgewicht), Schwimmen 20 %. Schwellentempo und FTP auf zwei Wegen. Erstens aus ruhigen Stücken (ab 6 Minuten gleichmäßig, ohne die ersten zwei): Puls gegen Tempo bzw. Watt, verlängert bis zum Schwellenpuls, aus 42, sonst 84 Tagen. Zweitens aus der härtesten Einheit der letzten 180 Tage, hochgerechnet auf eine Stunde: Laufen ab 85 % HFmax mit Tempo ~ Dauer^−0,057, Rad 5 min / 1,2, 10 min / 1,1, 20 min / 1,05, 30 min / 1,03, 60 min, harte Sätze als Summe; liegt der Wert aus 5 oder 10 min höher als der aus längeren Stücken, zählt die Mitte. Nach sechs Wochen verliert ein Beleg 0,6 % je Woche. CSS aus Test, zwei schnellsten Strecken und Sätzen mit kurzer Pause. Haltbarkeit: 55 % Puls-Drift langer Einheiten, 45 % längste Einheit aus 84 Tagen. Grundlage: 80 % CTL, 20 % aktive Wochen aus 12.",
  "deutung": "0 Einstieg, 50 gut trainiert, 80 vorn im Amateursport, 100 Weltklasse – eine Einordnung von Dreiklang, keine geeichte Messung. Schätzungen bleiben in der Nähe deines Profils (Laufen −15 bis +12 %, Rad −20 bis +25 %, Schwimmen ± 15 %). Fehlt ein Teil, wird der Rest hochgerechnet; verglichen wird nur mit Wochen, in denen dieselben Teile da sind. Fehlen seit mehr als drei Tagen Daten der Uhr, bleibt der letzte volle Stand stehen. Wichtig ist die Richtung über Wochen.",
  "quelle": "Joyner & Coyle, J Physiol 2008 · Maunder et al., Sports Med 2021 · Jones, J Physiol 2024 · Riegel, Am Sci 1981 · Allen & Coggan 2010 · Wakayoshi et al., Eur J Appl Physiol 1992"
 },
 {
  "id": "laufwaechter",
  "bereich": "Training",
  "kennzahl": "Lauf-Belastungswächter",
  "formel": "Budget der Woche = Ø der 4 Wochen davor × (1 + Steigerungsgrenze aus dem Profil, Standard 10 %). Nach einer Pause (4-Wochen-Schnitt unter 8 km): halber früherer Schnitt, mindestens 10 km. Rot: Schmerz ab 3/10 an Schienbein, Knie, Achillessehne, Fuß oder Hüfte in den letzten 7 Tagen, letzte 7 Tage mehr als 30 % über dem 4-Wochen-Schnitt oder Woche mehr als 15 % über dem Budget. Gelb: leichter Schmerz, Steigerung über der Grenze, Budget erreicht, 3 Lauftage am Stück oder Schrittfrequenz mehr als 5 unter dem Ziel.",
  "deutung": "Knochen und Sehnen passen sich langsamer an als Herz und Muskeln – deshalb begrenzt der Wächter die Kilometer, auch wenn sich die Ausdauer schon bereit anfühlt. Bei vielen Läufern ist das Schienbein (MTSS) der Schwachpunkt – besonders bei großen, schweren Athleten mit hohen Stoßkräften; eine höhere Schrittfrequenz senkt die Belastung pro Schritt.",
  "quelle": "Nielsen et al., J Orthop Sports Phys Ther 2014 · Moen et al., Sports Med 2009 · Heiderscheit et al., Med Sci Sports Exerc 2011"
 },
 {
  "id": "ftp",
  "bereich": "Leistung",
  "kennzahl": "FTP-Schätzung",
  "formel": "95 % des besten 20-Minuten-Werts; bester 60-Minuten-Wert als Untergrenze; Critical Power aus 5-, 10- und 20-Minuten-Bestwerten (lineare Arbeit-Zeit-Regression).",
  "deutung": "Trainingsbestwerte sind keine Tests – die echte Schwelle kann höher liegen. Ist die Critical Power kleiner als der 60-Minuten-Wert, waren die kurzen Bestwerte keine Maximalleistungen.",
  "quelle": "Allen & Coggan 2010 · Monod & Scherrer, Ergonomics 1965 · Jones et al., Med Sci Sports Exerc 2010"
 },
 {
  "id": "effizienz",
  "bereich": "Leistung",
  "kennzahl": "Aerobe Effizienz",
  "formel": "Rad: NP / Ø-Herzfrequenz. Lauf: steigungsbereinigtes Tempo (m/min) / Ø-Herzfrequenz.",
  "deutung": "Mehr Leistung oder Tempo pro Herzschlag bei vergleichbaren Einheiten zeigt eine bessere aerobe Basis.",
  "quelle": "Allen & Coggan 2010"
 },
 {
  "id": "entwicklung",
  "bereich": "Leistung",
  "kennzahl": "Deine Entwicklung",
  "formel": "Laufen: Herzschläge pro Kilometer = Ø-Puls × Minuten pro Kilometer (steigungsbereinigt) aus lockeren Läufen ab 3 km und 20 min, Puls bis 5 Schläge über der ersten Schwelle, höchstens 20 % der Zeit in Zone 4 und 5. Rad: Watt pro Herzschlag (NP ÷ Ø-Puls) aus Fahrten ab 30 min mit IF bis 0,85, umgerechnet auf deinen Median-Puls der letzten 12 Monate. Schwimmen: Zeit pro 100 m und Züge pro 25 m aus Becken-Einheiten ab 400 m in deiner üblichen Beckenlänge. Stand: Median der letzten 6 Wochen (mindestens 3 Einheiten, sonst die letzten 3 aus 90 Tagen). Vergleich: Median ±3 Wochen um denselben Tag vor 3, 6 oder 12 Monaten. Linie: Monatsmedian.",
  "deutung": "Ein Unterschied zählt erst über der üblichen Schwankung: Laufen und Rad 2 %, Ruhepuls 2 Schläge, HRV 5 %, VO2max 1 Punkt, Puls-Drift 1,5 Prozentpunkte. Hitze, Müdigkeit, Infekte und Pausen verschieben die Werte – darum Mediane und nur lockere Einheiten. Die Anpassungsuhr zählt Wochen in Folge mit mindestens zwei Ausdauereinheiten oder 90 Minuten.",
  "quelle": "Allen & Coggan 2010 · Friel, The Triathlete’s Training Bible 2016 · Buchheit, Front Physiol 2014 · Mujika & Padilla, Sports Med 2000"
 },
 {
  "id": "warum_einheit",
  "bereich": "Training",
  "kennzahl": "Warum diese Einheit",
  "formel": "Aus denselben Regeln, nach denen der Plan baut: Phase und Woche, Wochenumfang je Sportart, Anteil und Obergrenze der langen Einheit (in der Entlastung 70 %, im Tapering 65 bzw. 50 %), kürzeste sinnvolle Einheit, Mindestdauer harter Einheiten, Nachbartage auch über die Wochengrenze. Beim Laufen zusätzlich der längste Lauf der letzten 30 Tage.",
  "deutung": "Jede Einheit bekommt bis zu vier Merkmale mit drei Stufen. Die Fragen zur Länge folgen der naheliegenden Alternative: 40 Minuten statt eines langen Laufs, eine Stunde statt eines lockeren Laufs, zwei Stunden statt einer lockeren Fahrt.",
  "quelle": "Seiler, IJSPP 2010 · Frandsen et al., Br J Sports Med 2025 · Romijn et al., Am J Physiol 1993 · Buchheit & Laursen, Sports Med 2013"
 },
 {
  "id": "kadenz",
  "bereich": "Leistung",
  "kennzahl": "Schrittfrequenz",
  "formel": "Schritte pro Minute laut Garmin, Läufe ab 2 km.",
  "deutung": "5–10 % mehr Schritte pro Minute senken die Belastung an Knie und Hüfte – ein Schutzhebel für große Läufer.",
  "quelle": "Heiderscheit et al., Med Sci Sports Exerc 2011"
 },
 {
  "id": "vo2max",
  "bereich": "Fitness-Alter",
  "kennzahl": "VO2max-Schätzung",
  "formel": "Läufe ab 20 min (Tempo 8–24 km/h) mit Puls zwischen 60 und 90 % und Radeinheiten ab 30 min zwischen 55 und 90 % der Herzfrequenzreserve: Sauerstoffbedarf aus Tempo bzw. Leistung (ACSM: Laufen 0,2 · m/min, Rad 10,8 · W/kg + 3,5), geteilt durch den Anteil der Herzfrequenzreserve, plus 3,5 ml/kg/min Ruhebedarf. Rad-Werte werden mit deinem persönlichen Faktor (Lauf- zu Rad-Median, sonst 1,07) auf Laufniveau gebracht. Wert = Median der letzten 90 Tage; ab 2 Wochen ohne neue Werte rund 0,25 % weniger pro Tag (höchstens 15 %). Ohne passende Einheiten: 15,3 · HFmax / Ruhepuls.",
  "deutung": "Eine Schätzung, kein Labortest – aber über viele Einheiten erstaunlich stabil. Gleichmäßige, längere Einheiten im mittleren Pulsbereich liefern die besten Werte.",
  "quelle": "ACSM’s Guidelines for Exercise Testing and Prescription · Swain & Leutholtz, Med Sci Sports Exerc 1997 · Uth et al., Eur J Appl Physiol 2004 · Mujika & Padilla, Sports Med 2000"
 },
 {
  "id": "fitness_alter",
  "bereich": "Fitness-Alter",
  "kennzahl": "Fitness-Alter",
  "formel": "Fitness-Alter = Kalenderalter + Summe der Faktoren in Lebensjahren. VO2max: −1,6 Jahre je 3,5 ml/kg/min (1 MET) über dem Schnitt deines Alters und Geschlechts (HUNT-Normen), höchstens ±10. Lebensstil zusammen höchstens ±6: Ruhepuls, Intensitätsminuten pro Woche (intensive zählen doppelt), Schlafdauer, Schlafrhythmus (Streuung der Einschlafzeit), Schritte, Körperfett oder BMI und HRV gegen den Alterswert – jeweils aus den letzten 30 Tagen. Wöchentlich über 12 Monate; Alterungstempo = Steigung der letzten 26 Wochen.",
  "deutung": "Die Umrechnung in Jahre folgt dem Sterberisiko: Es verdoppelt sich etwa alle acht Lebensjahre, 1 MET mehr Fitness senkt es um rund 13 %. Ein Alterungstempo unter 1,0× heißt, dass dein Fitness-Alter langsamer steigt als die Zeit – unter 0 wirst du gerade jünger.",
  "quelle": "Nes et al., Med Sci Sports Exerc 2013 · Kodama et al., JAMA 2009 · Loe et al., PLoS One 2013 · Mandsager et al., JAMA Netw Open 2018 · Paluch et al., Lancet Public Health 2022 · Cappuccio et al., Sleep 2010 · Windred et al., Sleep 2024"
 },
 {
  "id": "physik",
  "bereich": "Rennen",
  "kennzahl": "Rad-Split-Modell",
  "formel": "P · η = ½ · ρ · CdA · v³ + Crr · m · g · v (flach, windstill), η = 0,976. CdA, Rollwiderstand und Radgewicht sind Schätzwerte aus deinem Profil.",
  "deutung": "Das Modell erklärte in der Validierung 97 % der gemessenen Leistung. Hügel und Wind kosten zusätzlich Zeit – der Wert ist eine Untergrenze.",
  "quelle": "Martin et al., J Appl Biomech 1998"
 },
 {
  "id": "saison",
  "bereich": "Rennen",
  "kennzahl": "Saison, Phasen und Countdown",
  "formel": "Rückwärts vom nächsten A-Rennen: Rennwoche (7 Tage), Tapering (je nach Distanz 5–17 Tage gesamt), Spitze (1–2 Wochen), Aufbau (6–8 Wochen), Grundlage (12 Wochen), davor Vorbereitung. Nach einem A-Rennen folgt der Übergang (4–14 Tage). CTL-Prognose: Steigerung je Phase (Vorbereitung +2–4, Grundlage +3–5, Aufbau +4–7, Spitze 0–3 pro Woche), im Tapering rund 10 % Abfall. Form am Renntag: Langdistanz +15 bis +25, kurze Rennen +5 bis +15. B-Rennen: Mini-Tapering, C-Rennen: durchtrainieren.",
  "deutung": "Ein gutes Tapering senkt den Umfang um 40–60 % und hält die Intensität – nach Studien bringt das im Mittel rund 3 % Leistung. Die Phasen sind ein Rahmen: Krankheit, Urlaub oder Beruf verschieben sie, die App rechnet täglich neu.",
  "quelle": "Bosquet et al., Med Sci Sports Exerc 2007 · Mujika & Padilla, Med Sci Sports Exerc 2003 · Friel, The Triathlete’s Training Bible"
 },
 {
  "id": "gym",
  "bereich": "Gym",
  "kennzahl": "Workouts im Gym-Bereich",
  "formel": "Tag (z. B. Beine, Oberkörper, Läufer-Prävention) bestimmt die Bewegungsmuster, der Schwerpunkt die Vorgabe: Maximalkraft 4 × 4–6 (2–3 min Pause), Muskelaufbau 3 × 8–12 (60–90 s), Kraftausdauer 3 × 15–20 als Zirkel, Schnellkraft explosiv 3–6 Wdh., Stabilität 3 × 10–15 langsam. Die Ausrüstung filtert die Übungen; ohne passende schwere Übung ersetzt eine einbeinige Variante die beidbeinige. Der Schwerpunkt folgt deiner Trainingsphase, wenn du keinen wählst.",
  "deutung": "Schweres Krafttraining verbessert die Laufökonomie und die Kraft am Pedal, ohne nennenswert Masse aufzubauen. Kraft- und Stabilitätstraining senkt Sportverletzungen deutlich – Waden, Schienbein und Hüfte sind für Läufer besonders wichtig.",
  "quelle": "Rønnestad & Mujika, Scand J Med Sci Sports 2014 · Beattie et al., Sports Med 2014 · Lauersen et al., Br J Sports Med 2014 · ACSM Position Stand, Med Sci Sports Exerc 2009"
 },
 {
  "id": "befinden",
  "bereich": "Befinden",
  "kennzahl": "Morgen-Check-in",
  "formel": "Fünf Fragen je 1–5 (Schlafqualität, Energie, Muskeln, Stress, Stimmung; 5 = bestens), Summe 5–25. Ab 7 Einträgen Vergleich mit deinen letzten 28: z = (Summe − Mittel) / Streuung (mindestens 1,5 Punkte). Davor gilt 17 als neutral.",
  "deutung": "Subjektive Werte zeigen Über- und Unterbelastung oft früher und zuverlässiger als HRV oder Ruhepuls. Am besten jeden Morgen direkt nach dem Aufstehen ausfüllen – ehrlich und ohne nachzudenken.",
  "quelle": "McLean et al., IJSPP 2010 · Saw et al., Br J Sports Med 2016"
 },
 {
  "id": "schmerz",
  "bereich": "Befinden",
  "kennzahl": "Schmerz- und Infektregeln",
  "formel": "Schmerz ab 3/10 an Schienbein, Knie, Achillessehne, Fuß oder Hüfte → kein Laufen. Ab 5/10 egal wo → pausieren und ärztlich abklären. Ab 7/10 oder bei Krankheitsgefühl → Tune höchstens 33.",
  "deutung": "Bewusst streng: Beim Laufen wirken ein Mehrfaches des Körpergewichts als Stoßkraft, und Schienbeinschmerz kann der Beginn einer Knochenstress-Reaktion sein. Sehnen vertragen in der Reha leichten Schmerz (bis 5/10, wenn er bis zum Morgen abklingt) – Knochen nicht.",
  "quelle": "Moen et al., Sports Med 2009 · Silbernagel et al., Am J Sports Med 2007 · Schwellnus et al., Br J Sports Med 2016"
 },
 {
  "id": "gewicht",
  "bereich": "Körper",
  "kennzahl": "Gewicht & W/kg",
  "formel": "7-Tage-Mittel deiner Garmin-Messungen. Alle W/kg im Dashboard = Watt / Referenzgewicht der Trainingsphase (Profil).",
  "deutung": "Das Tagesgewicht schwankt durch Wasser und Glykogen um 1–2 kg. Ein festes Referenzgewicht verhindert Mischrechnungen; weicht dein Mittel um mehr als 1,5 kg ab, zeigt die App beide Werte.",
  "quelle": "Allen & Coggan 2010"
 },
 {
  "id": "ernaehrung",
  "bereich": "Körper",
  "kennzahl": "Kohlenhydrate & Eiweiß pro Tag",
  "formel": "Aus deinem Garmin-Ernährungsprotokoll. Kohlenhydrat-Spanne nach Trainingsstunden des Tages: unter 0,5 h 3–5, unter 1,5 h 5–7, unter 3,5 h 6–10, darüber 8–12 g pro kg. Eiweiß 1,2–2,0 g pro kg.",
  "deutung": "Die Spanne folgt dem Bedarf: an langen Tagen deutlich mehr, an Ruhetagen weniger. Dauerhaft zu wenig Energie bremst die Anpassung und erhöht das Verletzungsrisiko (RED-S).",
  "quelle": "Burke et al., J Sports Sci 2011 · Thomas et al., Med Sci Sports Exerc 2016 · Mountjoy et al., Br J Sports Med 2018"
 },
 {
  "id": "fueling",
  "bereich": "Körper",
  "kennzahl": "Fueling pro Stunde",
  "formel": "Kohlenhydrate während der Einheit / Dauer in Stunden. Garmin-Einträge zählen, wenn sie zwischen 15 min vor dem Start und 30 min nach dem Ende liegen; sonst dein Eintrag in der App. Ziel Rad: deine Spanne aus dem Profil (Standard 60–90 g/h), Lauf 60–90 g/h.",
  "deutung": "Über 60 g/h braucht es Glukose-Fruktose-Mischungen, über 90 g/h muss der Darm das im Training lernen – darum die Spanne im Profil schrittweise steigern. Garmins geschätzter Schweißverlust hilft, die Trinkmenge zu planen.",
  "quelle": "Jeukendrup, Sports Med 2014"
 },
 {
  "id": "css",
  "bereich": "Schwimmen",
  "kennzahl": "Critical Swim Speed (CSS)",
  "formel": "CSS = 200 m / (T400 − T200) aus zwei maximalen Tests über 400 m und 200 m mit Pause dazwischen, als Tempo pro 100 m. Intensität einer Einheit = CSS-Tempo / dein Tempo: unter 90 % locker, 90–97 % Ausdauer, 97–103 % Schwelle, darüber schnell.",
  "deutung": "Die CSS liegt nahe deiner Schwelle (maximales Laktat-Gleichgewicht). Tempi deutlich über der CSS über lange Strecken sind meist Bahnzählfehler und werden ausgeblendet.",
  "quelle": "Wakayoshi et al., Eur J Appl Physiol 1992 · Ginn 1993"
 },
 {
  "id": "schwimmtechnik",
  "bereich": "Schwimmen",
  "kennzahl": "SWOLF, Strecke pro Zug, Stroke-Index",
  "formel": "SWOLF = Sekunden + Züge pro Bahn (nur bei gleicher Beckenlänge vergleichbar). Strecke pro Zug = Tempo · 60 / Zugfrequenz. Stroke-Index = Tempo · Strecke pro Zug.",
  "deutung": "Mehr Strecke pro Zug bei gleichem Tempo ist ökonomischer – vor allem für große Athleten mit langen Armen. Ein steigender Stroke-Index zeigt bessere Technik.",
  "quelle": "Costill et al., Int J Sports Med 1985"
 },
 {
  "id": "rechner_schwimmen",
  "bereich": "Rennrechner",
  "kennzahl": "Schwimmen",
  "formel": "Zeit = Strecke · Tempo. Intensität = CSS-Tempo / Beckentempo; mit Neoprenanzug wird die Rennpace auf ein Beckentempo umgerechnet (Standard: Neo macht 3 % schneller).",
  "deutung": "Wie viel der Neo bringt, hängt von Anzug und Technik ab – den Wert kannst du anpassen. Eine Sekunde pro 100 m sind auf 3,8 km 38 Sekunden.",
  "quelle": "Chatard & Millet, Sports Med 1996 · Wakayoshi et al. 1992"
 },
 {
  "id": "rechner_rad",
  "bereich": "Rennrechner",
  "kennzahl": "Rad",
  "formel": "Je Kilometer: P · η = ½ · ρ · CdA · v³ + (Crr · m · g · cos θ + m · g · sin θ) · v. Höhenmeter als gleichmäßig welliges Profil (10-km-Wellen). IF = Watt / FTP, TSS = h · IF² · 100, Arbeit (kJ) = Watt · Sekunden / 1000 ≈ verbrauchte kcal.",
  "deutung": "Bei gleicher Leistung kosten Anstiege mehr Zeit, als Abfahrten zurückbringen – darum ist ein welliger Kurs langsamer. kJ ≈ kcal gilt, weil der Wirkungsgrad beim Radfahren rund 20–25 % beträgt. Die Vorlage „Wie <Rennen>“ rechnet ein echtes Rennen nach: Mit deiner Ø-Leistung und den Höhenmetern wird der CdA gesucht, bei dem das Modell deinen Split trifft – dieser effektive CdA enthält auch Wind, Kurven und Stopps.",
  "quelle": "Martin et al., J Appl Biomech 1998 · Allen & Coggan 2010"
 },
 {
  "id": "rechner_lauf",
  "bereich": "Rennrechner",
  "kennzahl": "Lauf",
  "formel": "Zeit = Summe der Pace je Kilometer. Abbau: ab dem gewählten Kilometer wird jeder Kilometer gleichmäßig langsamer, bis zum eingestellten Wert im Ziel (nur im letzten Lauf). Intensität = Schwellentempo / Rennpace – bei langen Rennen gegen VT1, bei kurzen gegen VT2.",
  "deutung": "Der Langdistanz-Marathon wird knapp unter VT1-Tempo gelaufen. Wer anfangs zu schnell ist, verliert hinten ein Vielfaches – das Ziel ist, den Abbau klein zu halten.",
  "quelle": "Seiler, IJSPP 2010"
 },
 {
  "id": "rechner_fueling",
  "bereich": "Rennrechner",
  "kennzahl": "Verpflegungsplan",
  "formel": "Trinken pro Stunde = Schweißrate − erlaubter Verlust / Renndauer (Rad + Lauf), höchstens 1 l/h; erlaubt sind 2 % der Referenz-Körpermasse. Kohlenhydrate aus der Flasche = getrunkene Flaschen pro Stunde × Gramm pro Flasche; den Rest bis zum Stundenziel liefern Gels in gleichen Abständen. Lauf: Gels nach Stundenziel, Trinken an den Verpflegungsstellen (angenommen etwa alle 2 km). Schweißrate: Median der Garmin-Schätzung aus deinen langen Einheiten oder dein eigener Wert.",
  "deutung": "Ab etwa 60 g/h ist die Glukose-Aufnahme im Darm gesättigt; mehr geht nur mit Glukose-Fruktose-Mischungen über einen zweiten Transporter. Hohe Mengen muss der Darm im Training lernen. Beim Trinken ist das Ziel, nicht mehr als 2 % Körpermasse zu verlieren – und nie mehr zu trinken, als man schwitzt. Am genauesten ist ein Wiegetest: 1 h im Renntempo, vorher und nachher wiegen, Getrunkenes dazurechnen.",
  "quelle": "Jeukendrup, Sports Med 2014 · Jeukendrup, Sports Med 2017 · Sawka et al., ACSM Position Stand, Med Sci Sports Exerc 2007"
 },
 {
  "id": "rechner_distanzen",
  "bereich": "Rennrechner",
  "kennzahl": "Alle Distanzen",
  "formel": "Erst Sportart, dann Distanz: Triathlon (Sprint, Olympisch, Mittel-, Langdistanz), Laufen (5 km bis Marathon), Rad (Zeitfahren und Radmarathon), Schwimmen (Becken und Freiwasser) sowie Duathlon, Aquathlon und Swim & Run. Jede Distanz hat Abschnitte in Rennfolge und einen Rennbereich je Abschnitt: Schwimmen in % der CSS, Rad in % der FTP, Laufen in % des VT1- oder VT2-Tempos. „Aus meinen Daten“ nimmt jeweils die Mitte des Bereichs.",
  "deutung": "Je kürzer das Rennen, desto näher an oder über der Schwelle: Beim 5-km-Lauf liegt das Tempo über VT2, beim Marathon knapp darunter, bei der Langdistanz unter VT1. Die Bereiche sind Richtwerte – deine eigenen Rennen zeigen, wo du wirklich liegst.",
  "quelle": "Allen & Coggan 2010 · Friel, The Triathlete’s Training Bible · Seiler, IJSPP 2010"
 },
 {
  "id": "wkg",
  "bereich": "Werkzeuge",
  "kennzahl": "Watt pro Kilo",
  "formel": "W/kg = Leistung / Referenzgewicht. Einordnung der FTP: Männer ab 2,23 ausreichend, 2,79 gut, 3,93 sehr gut, 5,05 herausragend; Frauen ab 1,90 / 2,36 / 3,33 / 4,30. 1 kg weniger entspricht P / m Watt. W/CdA = Leistung / Luftwiderstandsfläche.",
  "deutung": "W/kg zählt am Berg. Im Flachen hängt das Tempo fast nur an W/CdA – wer groß ist, gewinnt dort mehr über die Position als über das Gewicht. Gerechnet wird immer mit dem Referenzgewicht, damit keine Werte mit unterschiedlicher Basis gemischt werden.",
  "quelle": "Allen & Coggan, Training and Racing with a Power Meter 2010"
 },
 {
  "id": "cda_tool",
  "bereich": "Werkzeuge",
  "kennzahl": "CdA & Zeitfahr-Setups",
  "formel": "Zeit je Setup mit dem Rad-Modell (P · η = ½ · ρ · CdA · v³ + Rollwiderstand und Steigung). Luftdichte ρ = p / (287,05 · T) mit p = 101.325 · (1 − 2,256·10⁻⁵ · Höhe)^5,256. Watt-Gegenwert: Leistung, die das erste Setup für dieselbe Zeit bräuchte. CdA aus einer Testfahrt: CdA = (η · P − Crr · m · g · v) / (½ · ρ · v³).",
  "deutung": "Bei 35–40 km/h macht der Luftwiderstand rund 80–90 % des Widerstands aus. Kleine Änderungen an Helm, Anzug oder Kopfhaltung bringen deshalb oft mehr als Wochen Training. Testfahrten nur bei Windstille und auf flacher Strecke, hin und zurück gemittelt.",
  "quelle": "Martin et al., J Appl Biomech 1998 · Debraux et al., Int J Sports Med 2011"
 },
 {
  "id": "tss_plan",
  "bereich": "Werkzeuge",
  "kennzahl": "NP, IF und TSS fürs Rennen",
  "formel": "Rad: IF = NP / FTP, TSS = Stunden · IF² · 100. Laufen: IF = VT2-Tempo / Renntempo, TSS = Stunden · IF² · 100. Schwimmen: IF = CSS / Renntempo, TSS = Stunden · IF³ · 100. Erholung: unter 150 TSS gering, 150–300 mittel, 300–450 hoch, über 450 sehr hoch.",
  "deutung": "Für die Langdistanz gilt ein Rad-TSS von etwa 250–285 (IF rund 0,68–0,72) als guter Bereich für gut vorbereitete Altersklassen-Athleten – mehr kostet fast immer Zeit im Marathon. Zeiten und Intensitäten kommen aus dem Rennrechner oder lassen sich direkt eingeben.",
  "quelle": "Allen & Coggan 2010 · Friel nach Rick Ashburn, TrainingPeaks · TrainingPeaks: sTSS und rTSS"
 },
 {
  "id": "gesundheitsbild",
  "bereich": "Gesundheit",
  "kennzahl": "Gesundheitsbild",
  "formel": "Zwölf Werte, jeder gegen dein eigenes Normal oder eine anerkannte Empfehlung: HRV und Ruhepuls (7-Tage-Schnitt gegen die letzten 60 Nächte: grün bis −0,5 bzw. +0,5 Standardabweichungen, rot ab 1,5), Befinden (Ø Check-ins 7 Tage: grün ab 60 %), Schlafdauer (Ø 7 Nächte gegen dein Schlafziel: grün ab 95 %, rot unter 85 %), Rhythmus (Streuung der Einschlafzeit über 14 Nächte: grün bis 30 min, rot über 60 min), Atmung (Nacht gegen deine Basis, Warnung wie beim Tune), Schritte (Ø 7 Tage gegen dein Ziel: rot unter 70 %), Bewegung (Intensitätsminuten 7 Tage: grün ab 150), Fitness-Alter (grün bis zum Kalenderalter, rot ab 3 Jahren darüber), Stress und Body Battery (7-Tage-Schnitt gegen den Median der 4 Wochen davor), SpO₂ (Ø 7 Nächte: grün ab 95 %, rot unter 92 %).",
  "deutung": "Das Bild zeigt auf einen Blick, wo du gut liegst und was auffällt – die zwei auffälligsten Werte stehen mit einem Tipp oben. Ein einzelner gelber Wert ist normal; mehrere rote Werte über Tage sind ein Grund für Erholung. Stress, Body Battery und SpO₂ sind Schätzungen der Uhr und keine Diagnose.",
  "quelle": "Plews et al., Sports Med 2013 · Buchheit, Front Physiol 2014 · Watson et al., Sleep 2015 · Windred et al., Sleep 2024 · Paluch et al., Lancet Public Health 2022 · Bull et al., Br J Sports Med 2020"
 },
 {
  "id": "xp",
  "bereich": "Spiel",
  "kennzahl": "XP, Level und Quests",
  "formel": "XP pro Tag = Bewegung (1 je Minute, ab 120 min halb, ab 300 min nichts) + Schritte (1 je 200 bis 10.000, dann 1 je 400 bis 20.000) + Schlaf (10 ab 7 h, +10 ab Schlafziel) + Check-in (10) + App-Einträge (10, höchstens 3) + Plan-Einheiten (15) + erledigte Quests (15–40) + Tagesbonus (25). Wochenquests 60–150 XP, alle drei +100, Serienbonus 20 XP je Woche in Folge mit 150 Bewegungsminuten (höchstens 200). Trophäen: Bronze 50, Silber 100, Gold 200, Platin 400. Level n → n + 1 braucht 250 + 50 · (n − 1) XP. Startguthaben: die 30 Tage vor dem ersten Öffnen.",
  "deutung": "Belohnt wird Regelmäßigkeit, nicht Härte: Lange Einheiten zählen ab 2 Stunden nur halb, Schritte, Schlaf und Check-ins bringen jeden Tag Punkte – auch ohne Sport. An Tagen mit rotem Tune gibt es Erholungs-Quests statt Leistungs-Quests; seit Version 8 bringen dann harte Minuten (Pulszone 4–5) keine XP, und wer sich schont (unter 5 harten Minuten, höchstens 90 Minuten Bewegung), bekommt +20 XP „klug erholt“. Wer Trinken oder Eiweiß notiert, kann dafür Quests bekommen. Abgeschlossene Monate werden als Summe gespeichert, damit XP nicht verschwinden, wenn Garmin-Daten nach 400 Tagen gelöscht werden. Seit Version 9 schützt Krankheit die Wochenserie: Sind an mindestens zwei Tagen einer Woche „Ich fühle mich krank“ (Check-in) oder der Schutzmodus der Frühwarnung aktiv, reißt die Serie nicht – die Woche zählt nur nicht mit.",
  "quelle": "Bull et al., Br J Sports Med 2020 (WHO) · Paluch et al., Lancet Public Health 2022 · Watson et al., Sleep 2015"
 },
 {
  "id": "gefuehl",
  "bereich": "Befinden",
  "kennzahl": "Tune nach Gefühl (ohne Uhr)",
  "formel": "z = 0,6 · Befinden + 0,2 · Ruhepuls + 0,2 · Schlaf, geteilt durch die Summe der eingetragenen Gewichte. Befinden als Abweichung von deinen letzten Check-ins; Ruhepuls von Hand gegen deine Einträge der letzten 60 Tage (ab 5 Einträgen, Streuung mindestens 2 bpm, niedriger ist besser); Schlaf: (Anteil am Schlafbedarf − 0,85) / 0,15. Score = Φ(z / Streuung der Gewichte) · 100, begrenzt auf 1–99. Obergrenzen: Krankheitsgefühl oder Schmerz ab 7 → höchstens 33; Schlaf unter 50 % des Bedarfs → 33, unter 65 % → 66.",
  "deutung": "Gleiche Ampel wie mit Uhr: 67–99 bereit, 34–66 moderat, 1–33 erholen. Ohne Uhr ist dein Gefühl der wichtigste Wert – kurze Fragebögen zeigen Überlastung oft zuverlässiger als einzelne Messwerte. Ruhepuls und Schlaf von Hand machen den Wert genauer, sind aber freiwillig.",
  "quelle": "Saw et al., Br J Sports Med 2016 · Buchheit, Front Physiol 2014 · Watson et al., Sleep 2015"
 },
 {
  "id": "zeitfenster",
  "bereich": "Alltag",
  "kennzahl": "Dein Tag: Tagestyp und Zeitfenster",
  "formel": "Aufstehzeit aus Garmin (Aufwachen), sonst aus deinem Profil, sonst Median der letzten 14 Nächte (ab 5), sonst 7:00. Bettzeit = Aufstehen + 24 h − Schlafbedarf − 15 min Einschlafen, bei rotem Tune 30 min früher. Koffein bis Bettzeit − 8,8 h, letzte große Mahlzeit bis − 3 h, Licht dimmen ab − 1 h, Tageslicht bis Aufstehen + 1 h. Konzentration: Aufstehen + 2,5 bis + 5,5 h, Tief: + 6,5 bis + 8,5 h. Tagestyp: grün → Fokus-Tag, gelb → normal, rot → Schon-Tag; Schlaf unter 75 % des Bedarfs macht aus Fokus normal, unter 60 % oder Krankheitsgefühl immer Schon-Tag, viel Stress im Check-in macht aus Fokus normal.",
  "deutung": "Richtwerte, keine Pflicht. Die Fenster wandern mit deiner Aufstehzeit. Am Schon-Tag zählt Erholung: kurze Termine, Licht und lockere Bewegung, früher ins Bett.",
  "quelle": "Gardiner et al., Sleep Med Rev 2023 · St-Onge et al., Adv Nutr 2016 · Chang et al., PNAS 2015 · Wright et al., Curr Biol 2013 · Valdez et al., Chronophysiol Ther 2012 · Lim & Dinges, Psychol Bull 2010"
 },
 {
  "id": "tagesziele",
  "bereich": "Alltag",
  "kennzahl": "Trink- und Eiweißziel",
  "formel": "Trinken: Grundbedarf 2,0 l (Männer), 1,6 l (Frauen), 1,8 l ohne Angabe – das sind 80 % der EFSA-Gesamtwasserzufuhr, der Rest kommt mit dem Essen – plus Trainingszeit × Schweißrate (aus deinen Tests, sonst 0,5 l/h), auf 100 ml gerundet. Eiweiß: Fokus Alltag 0,8 g/kg (ab 65 Jahren 1,0), sonst 1,6 g/kg Referenzgewicht, auf 5 g gerundet. Eigene Ziele ersetzen beides.",
  "deutung": "Richtwerte für gesunde Erwachsene. Durst und heller Urin sind gute Wegweiser; mehr Eiweiß als etwa 1,6 g/kg bringt im Mittel keinen zusätzlichen Muskelaufbau.",
  "quelle": "EFSA NDA Panel, EFSA J 2010 · DGE-Referenzwerte · Morton et al., Br J Sports Med 2018 · Sawka et al., Med Sci Sports Exerc 2007"
 },
 {
  "id": "mit_ohne",
  "bereich": "Alltag",
  "kennzahl": "Vergleich mit und ohne",
  "formel": "Tage der letzten 120 mit Eintrag im Tagesprotokoll werden geteilt: mit dem Merkmal (z. B. ein Eintrag deines Stacks oder Koffein nach dem Stopp) und ohne. Verglichen wird die folgende Nacht bzw. der nächste Morgen: HRV, Tiefschlaf, Schlafdauer, Befinden. Mittelwert-Differenz mit 95-%-Intervall (Welch-t-Test), ab je 8 Tagen.",
  "deutung": "„Klarer Unterschied“ heißt: Das Intervall schließt null aus. Es bleibt eine Beobachtung – Tage mit und ohne unterscheiden sich oft auch sonst (Training, Stress, Alkohol). Dreiklang gibt keine Empfehlungen zu Nahrungsergänzung.",
  "quelle": "Welch, Biometrika 1947 · Gardiner et al., Sleep Med Rev 2023"
 },
 {
  "id": "schrittziel",
  "bereich": "Gesundheit",
  "kennzahl": "Dynamisches Schrittziel",
  "formel": "Median deiner Schritte der 28 Tage davor (ab 10 Tagen mit Schritten) + 500, auf 500 gerundet, begrenzt auf 5.000–12.000. An Tagen mit rotem Tune × 0,8 (mindestens 4.000). Sonst gilt dein festes Ziel.",
  "deutung": "Das Ziel wächst mit deinem Alltag, statt dich mit einer festen Zahl zu überfordern. Gesundheitlich lohnen sich vor allem die ersten Tausend Schritte mehr; der Nutzen flacht bei 8.000–10.000 (unter 60) bzw. 6.000–8.000 (ab 60) ab.",
  "quelle": "Paluch et al., Lancet Public Health 2022 · Saint-Maurice et al., JAMA 2020"
 },
 {
  "id": "kh_bedarf",
  "bereich": "Körper",
  "kennzahl": "Kohlenhydrate nach Trainingslast",
  "formel": "Trainingsminuten des Tages (aus dem Plan oder aus Garmin, das Größere; Mobilität zählt nicht): unter 45 min 3–5 g/kg, unter 90 min 5–7 g/kg, unter 4 h 6–10 g/kg, darüber 8–12 g/kg Referenzgewicht. Briefing vor Schlüsseleinheiten (Rennen, Rad ab 150 min, Lauf ab 100 min, harte oder Koppel-Einheiten ab 75 min): am Vortag 7–10 g/kg (Rennen ab 90 min: 10–12 g/kg Laden), 2–3 h vorher 1–2 g/kg, unterwegs g/h nach Dauer bzw. deinem Rad-Ziel aus dem Profil. Flasche: Maltodextrin : Fruktose = 1 : 0,8.",
  "deutung": "„Fuel for the work required“: An leichten Tagen moderate Mengen, an harten und langen Tagen deutlich mehr – damit die Speicher voll sind, wenn es zählt. Ungewohnt hohe Mengen unterwegs erst im Training testen.",
  "quelle": "Thomas, Erdman & Burke, Med Sci Sports Exerc 2016 · Burke et al., J Sports Sci 2011 · Impey et al., Sports Med 2018 · Jeukendrup, Sports Med 2014 · O'Brien et al., Med Sci Sports Exerc 2013"
 },
 {
  "id": "schweissrate",
  "bereich": "Körper",
  "kennzahl": "Schweißrate",
  "formel": "Verlust (l) = Gewicht vorher − nachher (kg) + Getrunkenes (l) − Toilette (l); Rate = Verlust / Dauer in Stunden. Gültig ab 20 min und 0,1–4 l/h. Je Bedingung (Rolle, kühl, mild, Hitze) der Median der letzten 5 Tests, insgesamt der Median der letzten 8. Trinkvorschlag im 3-h-Rennen: Schweißrate − 2 % des Körpergewichts verteilt auf 3 h.",
  "deutung": "Die Schweißrate schwankt stark mit Hitze, Tempo und Fitness (etwa 0,5 bis über 2 l/h). Ziel: höchstens etwa 2 % Gewichtsverlust, aber nie mehr trinken, als du schwitzt. Sie fließt in Trinkziel, Rennrechner und Briefing ein.",
  "quelle": "Sawka et al., Med Sci Sports Exerc 2007 · Baker, Sports Med 2017"
 },
 {
  "id": "material",
  "bereich": "Training",
  "kennzahl": "Kette wachsen und Laufschuh-Kilometer",
  "formel": "Kilometer aus Garmin je Einheit: Rad draußen und Rolle (Rolle ohne Strecke: Zeit × 30 km/h, geschätzt), Laufen auf Straße und Trail. Zuordnung: deine Auswahl je Einheit, sonst das Standard-Rad bzw. der Standard-Schuh für diesen Einsatz, sonst das einzige passende. Kette: Kilometer seit dem letzten Wachsen gegen dein Intervall (Standard 300 km), fällig ab 100 %. Schuh: Kilometer vorher + seit „zählen ab“ gegen deine Lebensdauer (Standard 700 km), Hinweis ab 90 %.",
  "deutung": "Die Grenzen sind Richtwerte, die du selbst festlegst – Wachs und Schuhe unterscheiden sich stark. Bei fälligem Material kommt ein Hinweis auf Heute und, wenn du willst, eine Push-Nachricht.",
  "quelle": "Malisoux et al., Scand J Med Sci Sports 2015"
 },
 {
  "id": "kraftwerte",
  "bereich": "Gym",
  "kennzahl": "Kraftwerte und Gewichte je Übung",
  "formel": "Geschätztes Maximum (1RM) aus einem Satz: Mittel aus Epley (Last × (1 + n / 30)) und Brzycki (Last × 36 / (37 − n)) mit n = Wiederholungen + Reserve (über 12 nur Epley). Arbeitsgewicht = 1RM × %1RM für das obere Ende der Ziel-Wiederholungen plus Reserve deiner Stufe, gerundet (Langhantel 2,5 kg, Kurzhantel 1–2 kg). Übungen mit Körpergewicht: Wiederholungen bis zur Grenze bzw. Zusatzgewicht. Rückmeldung: „zu leicht“ +2,5 %, „zu schwer“ −5 %, „genau“ rechnet neu.",
  "deutung": "Je näher an 3–8 Wiederholungen nah an der Grenze, desto genauer. Fünf Stufen von Einsteiger bis Leistungssport verändern Sätze, Wiederholungen und Reserve – damit auch Erfahrene wirklich gefordert sind.",
  "quelle": "LeSuer et al., J Strength Cond Res 1997 · Zourdos et al., J Strength Cond Res 2016 · ACSM Position Stand, Med Sci Sports Exerc 2009 · Refalo et al., Sports Med 2023"
 },
 {
  "id": "kraft_effekt",
  "bereich": "Gym",
  "kennzahl": "Kraft-Effekt für Rad und Laufen",
  "formel": "Anteil je Einheit = wirksame Bein-Sätze ÷ 4 (höchstens 1). Ein Satz zählt mit Gewicht bis 8 Wiederholungen voll, 9–12 zu 70 %, 13–20 zu 40 %, darüber zu 20 %, ohne Gewicht zu 30 %; Sprünge fürs Laufen voll, fürs Rad zu 30 %; eingelenkige Übungen zu 60 % (Wadenheben fürs Laufen voll). Woche S = min(1, Summe der Anteile ÷ 2). Regelmäßigkeit R je Woche: R + 0,12 · S · (1 − R) − 0,15 · max(0, 1 − 2 S) · R (die laufende Woche ohne Abbau). Beinkraft = geschätztes Maximum je Bein-Übung mit Gewicht (bestes der letzten zwei Einheiten, höchstens sechs Wochen alt) ÷ Startwert (bestes der ersten drei Einheiten), gewichtetes geometrisches Mittel; Zuwachs = höchster Stand der letzten zwölf Wochen − 1. Effekt = Kappe · min(R, 1 − e^(−Zuwachs ÷ 0,25)) mit Kappe 6 % (Laufen) und 4 % (Rad); Spanne × 0,5 bis × 1,5, höchstens 8 % und 6 %. In Prognosen zählt nur der Teil seit dem Datum des geltenden Schwellenwerts: FTP × (1 + Effekt Rad), Lauf-Tempo ÷ (1 + Effekt Laufen).",
  "deutung": "Eine Schätzung aus Studien-Mittelwerten, kein Messwert – Menschen sprechen unterschiedlich an, deshalb die Spanne. Zwei Einheiten pro Woche bauen auf, eine hält; nach etwa acht Wochen Pause ist das meiste weg. Vorgaben für Watt und Tempo bleiben bei den gemessenen Schwellen: Ein neuer Test zeigt, was angekommen ist, und setzt den Anteil in der Prognose auf null. Schwimmen bekommt keine Zahl.",
  "quelle": "Støren et al., Med Sci Sports Exerc 2008 · Sunde et al., J Strength Cond Res 2010 · Denadai et al., Sports Med 2017 · Blagrove et al., Sports Med 2018 · Rønnestad et al., Eur J Appl Physiol 2010 · Rønnestad et al., Scand J Med Sci Sports 2011 · Rønnestad et al., IJSPP 2016 · Millet et al., Med Sci Sports Exerc 2002 · Luckin-Baldwin et al., IJSPP 2021 · Zanini et al., Med Sci Sports Exerc 2025"
 },
 {
  "id": "seitenvergleich",
  "bereich": "Gym",
  "kennzahl": "Rechts und links (Seitenunterschied)",
  "formel": "Bei einseitigen Übungen je Satz rechts und links (Bein-Übungen von Anfang an, sonst auf Wunsch). Unterschied = (stärkere − schwächere Seite) ÷ stärkere Seite × 100 aus der Summe der Wiederholungen – bei Halteübungen der Sekunden – aller Sätze der letzten 42 Tage, in denen beide Seiten stehen; das Gewicht ist je Satz für beide Seiten gleich. Je Muskel: Mittel der Übungen, für die er Hauptmuskel ist, gewichtet nach Sätzen. Bewertet ab 3 Sätzen: unter 5 % ausgeglichen, 5–10 % im üblichen Rahmen, 10–15 % auffällig, ab 15 % deutlich. Für Volumen, geschätztes Maximum, Verlauf und Kraft-Effekt zählt je Satz der Mittelwert beider Seiten (gerundet).",
  "deutung": "Ein Hinweis, keine Diagnose: Bis etwa 10 % schwanken solche Werte von Tag zu Tag. Ab 10 % lohnt gezieltes Aufholen – mit der schwächeren Seite beginnen, beide Seiten gleich nah an die Grenze; einbeinig trainieren gleicht besser aus als beidbeinig. Dass Seitenunterschiede Verletzungen begünstigen, ist nicht belegt; mit Leistung beim Springen und Radfahren hängen sie zusammen. Der Vergleich stimmt nur, wenn beide Seiten ähnlich nah an die Grenze gehen.",
  "quelle": "Bishop et al., Strength Cond J 2018 · Bishop, Turner & Read, J Sports Sci 2018 · Helme et al., Phys Ther Sport 2021 · Gonzalo-Skok et al., IJSPP 2017"
 },
 {
  "id": "kraft_lauf",
  "bereich": "Training",
  "kennzahl": "Kraft und Laufen: Beinlast",
  "formel": "Beinlast eines Gym-Workouts = Sätze für Beine und Gesäß × Faktor des Ziels (Kraft und Aufbau 1, Power 0,8, Kraftausdauer 0,6, Stabilität 0,3) × Anstrengung / 7. Hinweis vor harten Läufen (Intervalle, Schwelle, Renntempo) als Warnung, vor langen Läufen als Hinweis, wenn die Beinlast gestern oder heute ab 8 oder vorgestern ab 12 liegt.",
  "deutung": "Schweres Beintraining kann die Qualität eines harten Laufs am nächsten Tag senken. Besser: harte Läufe vor dem Beintag oder mit mindestens einem Tag Abstand; locker laufen geht fast immer.",
  "quelle": "Doma et al., Sports Med 2017 · Eddens et al., Sports Med 2018"
 },
 {
  "id": "wochenrueckblick",
  "bereich": "Alltag",
  "kennzahl": "Wochenrückblick",
  "formel": "Montag bis Sonntag: Einheiten und Minuten (Garmin), erledigte Plan-Einheiten, Schlaf im Schnitt (Garmin, sonst Check-in), Schritte im Schnitt, Befinden im Schnitt, Gym-Workouts mit Sätzen, Tage mit erreichtem Trinkziel, XP und neue Trophäen – jeweils mit der Vorwoche verglichen. Push am Sonntag ab 17 Uhr.",
  "deutung": "Ein kurzer Blick zurück und eine Sache für die nächste Woche – aus dem schwächsten Bereich: Schlaf, Check-ins, Plan, Kraft oder Alltagsbewegung.",
  "quelle": "Bull et al., Br J Sports Med 2020 (WHO) · Watson et al., Sleep 2015"
 },
 {
  "id": "einfluss",
  "bereich": "Alltag",
  "kennzahl": "Was dich beeinflusst (Muster in deinen Daten)",
  "formel": "Tag d gegen den Morgen d + 1, letzte 120 Tage. Gewohnheiten: Koffein nach deinem Koffein-Stopp, 3 oder mehr Kaffee, Trink- und Eiweißziel erreicht, jeder Eintrag deines Stacks, vollgepackter Tag, mehr Schritte als dein Median, ≥ 15 min in Pulszone 4–5, ≥ 90 min Training, schwerer Beintag (Beinlast ≥ 8), Pilates/Yoga/Routine, spät ins Bett (Median + 45 min), gestresster Morgen (Check-in 1–2). Messwerte am Morgen danach: HRV, Ruhepuls (ohne Uhr: Check-in), Schlafdauer, Tiefschlaf, Tune, Befinden (Summe), Entspannung (Check-in), Stress laut Uhr. Je Paar mindestens 8 Tage mit und 8 ohne: Welch-Test (p über die unvollständige Betafunktion) und Hedges g. Über alle Paare Benjamini-Hochberg; gezeigt wird, was q ≤ 0,10 und |g| ≥ 0,35 erfüllt, höchstens sechs Funde.",
  "deutung": "Eine Beobachtung, kein Beweis: Tage mit und ohne unterscheiden sich oft auch sonst. Die Korrektur sorgt dafür, dass von den gezeigten Funden höchstens etwa jeder zehnte reiner Zufall wäre. Aufeinanderfolgende Tage sind nicht ganz unabhängig, deshalb sind die Ergebnisse eher optimistisch – am besten testest du einen Fund mit ein paar Wochen „mit“ und „ohne“.",
  "quelle": "Benjamini & Hochberg, J R Stat Soc B 1995 · Welch, Biometrika 1947 · Hedges, J Educ Stat 1981"
 },
 {
  "id": "fruehwarnung",
  "bereich": "Erholung",
  "kennzahl": "Frühwarnung und Schutzmodus",
  "formel": "Zeichen je Nacht: Ruhepuls ≥ 5 Schläge über der Basis (oder z ≤ −1,5 bei mindestens +3), HRV z ≤ −1,5, Atemfrequenz ≥ 1 Atemzug pro Minute über der Basis; ohne Uhr: Ruhepuls aus dem Check-in ≥ 5 über deinem Schnitt. „Achtung“: zwei Zeichen in einer Nacht oder dasselbe Zeichen drei Nächte nacheinander. „Schutzmodus“: drei Zeichen, zwei Zeichen in zwei Nächten nacheinander oder „Ich fühle mich krank“ im Check-in. Ohne Werte von heute zählt die letzte Nacht.",
  "deutung": "Ruhepuls, HRV und Atmung verändern sich bei Infekten oft ein bis zwei Tage vor den Beschwerden – aber auch nach Alkohol, Stress, Hitze oder harten Wochen. Im Schutzmodus empfiehlt Dreiklang Pause oder ganz lockere Bewegung, der Plan bleibt unverändert, die Wochenserie ist geschützt. Wiedereinstieg nach dem IOC-Konsens: erst ohne Fieber, 10–20 min bei 60–70 %, 24 h beobachten, dann Dauer, Häufigkeit und zuletzt Intensität steigern.",
  "quelle": "Mishra et al., Nat Biomed Eng 2020 · Quer et al., Nat Med 2021 · Miller et al., PLoS One 2020 · Radin et al., Lancet Digit Health 2020 · Schwellnus et al., Br J Sports Med 2022"
 },
 {
  "id": "wetter",
  "bereich": "Alltag",
  "kennzahl": "Wetter für deinen Tag",
  "formel": "Stündliche Vorhersage von Open-Meteo (Temperatur, gefühlte Temperatur, Regenwahrscheinlichkeit, Bewölkung, UV-Index) für den Ort, den du wählst – auf zwei Nachkommastellen gerundet, nur auf dem Gerät gespeichert, höchstens alle 3 Stunden neu geladen. Licht: Bewölkung in den ersten zwei Stunden nach dem Aufstehen (unter 50 % = sonnig). Regen: ab 60 % zwischen 7 und 21 Uhr. Hitze: gefühlt ab 27 °C oder gemessen ab 25 °C. UV: ab 3 Sonnenschutz mittags, ab 6 zwischen 11 und 16 Uhr. Frost: Tiefstwert ≤ 1 °C. An heißen Tagen nutzt das Trinkziel deine Schweißrate aus Tests bei Hitze.",
  "deutung": "Tipps statt automatischer Tempo- oder Watt-Abschläge: Wie stark Hitze bremst, hängt von Gewöhnung, Wind und Sonne ab – deshalb nach Gefühl und Puls steuern.",
  "quelle": "Open-Meteo.com (CC BY 4.0) · Racinais et al., Br J Sports Med 2015 · WHO, Global Solar UV Index 2002 · Wright et al., Curr Biol 2013"
 },
 {
  "id": "voller_tag",
  "bereich": "Alltag",
  "kennzahl": "Wie voll ist dein Tag?",
  "formel": "Ein Tipp auf Heute: leicht, normal oder vollgepackt (im Tagesprotokoll als 1–3). Vollgepackt: Tipps für Mikropausen (2 Minuten Atem-Seufzer zwischen Terminen), Bewegung in 5-Minuten-Stücken, kurzes Training (20–30 min locker) und einen festen Essensblock. Leicht und Fokus-Tag: Hinweis auf die lange oder harte Einheit. Der Wert fließt in „Was dich beeinflusst“ ein.",
  "deutung": "An vollen Tagen ist weniger mehr: kleine Pausen erhalten die Energie, statt unerreichbarer Ziele zählt das Machbare. Quests und XP ändern sich dadurch nicht.",
  "quelle": "Albulescu et al., PLoS One 2022 · Balban et al., Cell Rep Med 2023 · Dunstan et al., Diabetes Care 2012"
 },
 {
  "id": "termin",
  "bereich": "Alltag",
  "kennzahl": "Wichtiger Termin: Fahrplan",
  "formel": "Termin mit Art (Prüfung, Präsentation, Bergtour, Wettkampf, Reise, Sonstiges), Datum und optional Beginn. Aufstehen am Termintag = Beginn − Vorlauf (Prüfung und Präsentation 120 min, Bergtour 90, Wettkampf 150, Reise 90). Liegt das früher als sonst, verschiebt der Plan das Aufstehen in Schritten von 30 Minuten über die Tage davor (höchstens 6 Schritte); Bettzeit = Aufstehen am nächsten Tag + 24 h − Schlafbedarf − 15 min. Tipps je Phase: 7–3 Tage vorher, 2 Tage, Vortag, Tag selbst. Zeitfenster auf „Dein Tag“ übernehmen die frühere Bettzeit.",
  "deutung": "Der Schlaf in den Nächten vor einem wichtigen Tag zählt mehr als die letzte Nacht; die innere Uhr verschiebt sich nur langsam und braucht Morgenlicht. Kurz bewegen am Tag selbst macht wach. Im Sport bleibt die Intensität, der Umfang sinkt.",
  "quelle": "Okano et al., npj Sci Learn 2019 · Burgess et al., J Biol Rhythms 2003 · Chang et al., Brain Res 2012 · Bosquet et al., Med Sci Sports Exerc 2007 · Juliff et al., J Sci Med Sport 2015"
 },
 {
  "id": "sozialer_jetlag",
  "bereich": "Erholung",
  "kennzahl": "Wochenende gegen Wochentag",
  "formel": "Schlafmitte = (Einschlafen + Aufwachen) / 2 aus den letzten 28 Nächten; frei = Nächte mit Aufwachen am Samstag oder Sonntag (mind. 3), Werktag = Aufwachen Montag bis Freitag (mind. 6). Social Jetlag = Median frei − Median Werktag; Hinweise ab 1 Stunde. Sonntag-Fahrplan: Bett = Aufstehen am Werktag + 24 h − Schlafbedarf − 15 min, Koffein bis Bett − 8,8 h, Essen bis Bett − 3 h; am Wochenende höchstens etwa 1 Stunde länger schlafen. Am Sonntag übernehmen die Zeitfenster auf „Dein Tag“ die Montags-Aufstehzeit.",
  "deutung": "Spät ins Bett und lang ausschlafen am Wochenende verschiebt die innere Uhr nach hinten – Montag fühlt sich dann an wie ein kleiner Jetlag. Morgenlicht und regelmäßige Aufstehzeiten halten sie stabil.",
  "quelle": "Wittmann et al., Chronobiol Int 2006 · Roenneberg et al., Curr Biol 2012 · Burgess & Eastman, Neurosci Lett 2006 · Crowley & Carskadon, Chronobiol Int 2010"
 },
 {
  "id": "fokus_timer",
  "bereich": "Alltag",
  "kennzahl": "Fokus-Timer und Timer mit Ton",
  "formel": "Fokus-Tag 2 × 50 min mit 10 min Pause, normaler Tag 3 × 25 min mit 5 min Pause, Schon-Tag 2 × 25 min. Gym: „Satz geschafft“ startet die Pause der Übung (aus Ziel und Stufe, z. B. 2 min im Muskelaufbau), Zirkel 90 s nach jeder Runde; Kurz-Routinen und Pilates/Yoga zählen mit Tönen herunter. Töne über Web Audio (ohne Tondateien), Vibration, der Bildschirm bleibt an; Ton abschaltbar, nur auf dem Gerät gespeichert.",
  "deutung": "Pausen sind Teil des Trainings und der Konzentration: Sie halten Kraft und Aufmerksamkeit oben. Die Blocklängen sind Richtwerte – Hauptsache, du stehst in der Pause auf.",
  "quelle": "Albulescu et al., PLoS One 2022 · Lim & Dinges, Psychol Bull 2010 · ACSM Position Stand, Med Sci Sports Exerc 2009"
 },
 {
  "id": "ef_trend",
  "bereich": "Training",
  "kennzahl": "Grundlagen-Trend in Klartext",
  "formel": "Median der Effizienz (Lauf: Tempo pro Herzschlag, Rad: NP pro Herzschlag) der letzten 42 Tage gegen die 42 Tage davor, je mindestens 4 Einheiten. Lauf: Sekunden pro km bei gleichem Puls = heutiges Median-Tempo × Änderung; Rad: Watt bei gleichem Puls = Median-NP davor × Änderung. Unter ±1 % gilt als stabil.",
  "deutung": "Steigt die Effizienz, bist du bei gleichem Puls schneller – ein Zeichen für bessere Grundlagenausdauer, auch ohne Test. Hitze, Gelände, Müdigkeit und eine andere Mischung aus lockeren und harten Einheiten verschieben den Wert.",
  "quelle": "Allen & Coggan, Training and Racing with a Power Meter 2010"
 },
 {
  "id": "morgen_karten",
  "bereich": "Alltag",
  "kennzahl": "Dein Morgen in 3 Karten",
  "formel": "Karte 1: Tune (mit Uhr) oder Tune nach Gefühl, Schlaf, HRV und Ruhepuls gegen dein Normal, Frühwarnung. Karte 2: Einheiten aus dem Plan, Tagestyp mit dem wichtigsten Tipp, Konzentrationsfenster, Termin der nächsten 7 Tage. Karte 3: Trink- und Eiweißziel, ein Wetter-Tipp und ein Begriff aus dem Wissen. Vorlesen über die Sprachausgabe deines Geräts.",
  "deutung": "Der Morgen auf einen Blick – in etwa 10 Sekunden, oder vorgelesen, während du dich fertig machst.",
  "quelle": "–"
 },
 {
  "id": "auto_regulierung",
  "bereich": "Training",
  "kennzahl": "Heute angepasst (Auto-Regulierung)",
  "formel": "Nur für heute und nur, wenn Tune von heute oder gestern Nacht stammt. Rot (Tune rot, Schutzmodus oder Überlastungs-Wächter): harte, lange und Test-Einheiten werden locker – Laufen und Schwimmen höchstens 40 min, Rad 60 min; lockere Einheiten 25 % kürzer; Kraft als leichte Aktivierung (2 × 10–12). Gelb (Tune gelb oder Frühwarnung): Intervalle ein Drittel weniger (bei 2 Wiederholungen ein Drittel kürzer), VO2max und Sprint höchstens Schwelle, sonst unteres Ende des Zielbereichs; lange Einheiten −20 % ohne Renntempo; Tests verschieben; Kraft 1 Satz weniger. Läufe zusätzlich nach Bein-Last: ACWR der Beine über 1,3 → mindestens gelb, über 1,5 → rot.",
  "deutung": "Der Plan selbst bleibt, nur die heutige Einheit wird leichter. „Original zeigen“ stellt die geplante Einheit wieder her.",
  "quelle": "Kiviniemi et al., Eur J Appl Physiol 2007 · Javaloyes et al., IJSPP 2019"
 },
 {
  "id": "plan_last",
  "bereich": "Training",
  "kennzahl": "Geplante Last je Einheit",
  "formel": "TSS = Stunden × IF² × 100 mit typischer Intensität je Einheit (z. B. lockerer Lauf IF 0,68, Schwelle 0,84, Sweet Spot 0,80, lange Ausfahrt 0,68, mit Renntempo +0,04). Kraft: 45 TSS pro Stunde (Stabilität die Hälfte), Pilates & Yoga 15. Bein-Last: Lauf × 1, Rad × 0,15, Schwimmen 0; Kraft nach Workout (Beine & Gesäß bzw. Beine & Rumpf 0,9 Punkte je Minute, Ganzkörper 0,5, Oberkörper 0,05). Kreislauf-Last: TSS, Kraft zur Hälfte. Intervalle mit eigener Einstellung (Regler): Die Intensität des Plan-Typs gilt für die geplante Einheit als Ganzes; daraus folgt die des Hauptteils, IF_z² = (Minuten × IF² − (Minuten − Arbeit) × IF_locker²) ÷ Arbeit, höchstens 1,1². Arbeit sind die Minuten im Zielbereich (Wiederholungen × Länge, ohne Pausen). Die Belastung des Plans bleibt; dazu kommt (ΔArbeit × (IF_z² − IF_locker²) + ΔMinuten × IF_locker²) ÷ 60 × 100.",
  "deutung": "Grundlage für Doppeltage, Domino-Vorschau und „Was wäre, wenn …?“. Eine Schätzung – die echte Last kommt danach aus deinen Garmin-Daten.",
  "quelle": "Allen & Coggan, Training and Racing with a Power Meter 2019"
 },
 {
  "id": "kanaele",
  "bereich": "Training",
  "kennzahl": "Beine gegen Kreislauf",
  "formel": "Je Tag Bein-Last = Lauf-TSS + 0,15 · Rad-TSS + 0,5 · sonstige TSS + 4 Punkte je harter Beinsatz im Gym (Sätze × Zielfaktor × RPE/7; Garmin-Kraft ohne Gym-Eintrag zur Hälfte). Kreislauf-Last = TSS aller Ausdauereinheiten + halbe Kraft-TSS. Je Kanal akute (7 Tage) gegen chronische Last (28 Tage), exponentiell gewichtet; Bein-ACWR ab 4, Kreislauf-ACWR ab 8 Punkten pro Tag im 28-Tage-Mittel. Gestrichelt: geplante Tage aus dem Plan.",
  "deutung": "0,8–1,3 günstig, darüber erhöht, ab 1,5 ein Sprung. Steigt die Bein-Last deutlich schneller als die Kreislauf-Last, lieber Rad oder Schwimmen statt mehr Laufen – Sehnen und Knochen passen sich langsamer an.",
  "quelle": "Williams et al., Br J Sports Med 2017 · Gabbett, Br J Sports Med 2016 · Magnusson et al., Nat Rev Rheumatol 2010 · Doma et al., Sports Med 2017"
 },
 {
  "id": "ueberlastung",
  "bereich": "Training",
  "kennzahl": "Überlastungs-Wächter",
  "formel": "Die letzten 4 Nächte mit Tune, ohne Lücke, jeweils niedriger als die Nacht davor; zusammen mindestens 10 Punkte gefallen und zuletzt unter deinem Median der letzten 4 Wochen. Dazu hohe Last am letzten Tag: ACWR ≥ 1,2, Form ≤ −15 oder TSS der letzten 7 Tage ≥ 1,2 × Wochenschnitt der letzten 28 Tage (mindestens 150 TSS in 28 Tagen).",
  "deutung": "Ein Entlastungstag (höchstens 30 min locker, wenn möglich Rad oder Schwimmen) jetzt, statt später einer ganzen Woche. „Nicht jetzt“ blendet den Hinweis für heute aus.",
  "quelle": "Meeusen et al., Med Sci Sports Exerc 2013 · Plews et al., IJSPP 2012"
 },
 {
  "id": "formprognose",
  "bereich": "Training",
  "kennzahl": "Was wäre, wenn …? (Formprognose)",
  "formel": "Fitness (42 Tage) und Ermüdung (7 Tage) vom letzten Tag mit Garmin-Daten aus weitergerechnet; bis heute die echte TSS, ab heute die geplante Last je Tag. Form = Fitness − Ermüdung des Vortags. Verschieben tauscht wie im Plan zwei Tage; liegen danach zwei harte Tage nebeneinander, wird einer locker (Domino-Vorschau).",
  "deutung": "Zeigt, wie frisch du nach Plan am Wochenende oder Renntag wärst. Tune selbst lässt sich nicht vorhersagen.",
  "quelle": "Banister et al., Aust J Sports Med 1975 · Allen & Coggan 2019"
 },
 {
  "id": "lag2",
  "bereich": "Alltag",
  "kennzahl": "Was dich beeinflusst: zwei Nächte später",
  "formel": "Für harte Minuten, lange Einheiten, schwere Beintage, volle Tage, späte Abende, Alkohol und Stress zusätzlich zum Morgen danach auch der Morgen nach der zweiten Nacht (Lag 2) – gegen HRV, Ruhepuls, Tune und Befinden. Benjamini-Hochberg über alle Vergleiche zusammen; hält ein Effekt beide Nächte an, zählt er einmal mit Hinweis.",
  "deutung": "Manches wirkt verzögert: Ein harter Tag oder ein später Abend zeigt sich oft erst in der zweiten Nacht.",
  "quelle": "Benjamini & Hochberg, J R Stat Soc B 1995 · Stanley et al., Sports Med 2013"
 },
 {
  "id": "glykogen",
  "bereich": "Rennen",
  "kennzahl": "Renn-Zeitachse: Glykogen",
  "formel": "Speicher = 7 g/kg Körpergewicht (Muskel nach Carb-Loading) + 90 g (Leber). Je Minute: Energie (Rad: NP × 3,6 × 0,97 kcal/h; Laufen: 1 kcal je kg und km; Schwimmen: 9 kcal je kg und Stunde; Wechsel 5) × Kohlenhydrat-Anteil nach Intensität (IF 0,55 → 42 %, 0,72 → 58 %, 0,85 → 72 %, 1,0 → ~88 %) ÷ 4,1 = g/h. Aufnahme aus Flaschen und Gels, verwertet höchstens 90 g/h. Unter 25 % sinkt die Nutzung (der Körper weicht auf Fett aus).",
  "deutung": "Eine grobe Schätzung zum Planen: Wann es knapp wird und wie viel mehr Kohlenhydrate das verschieben. Tempo und Verpflegung im Training üben.",
  "quelle": "Romijn et al., Am J Physiol 1993 · van Loon et al., J Physiol 2001 · Jeukendrup, Sports Med 2014"
 },
 {
  "id": "schwellen_verlauf",
  "bereich": "Training",
  "kennzahl": "Schwellen mit Gültigkeitsdatum",
  "formel": "Ändern sich FTP, CSS, Schwellenpuls, VT1/VT2-Puls oder -Tempo oder Maximalpuls, speichert das Profil den Stand mit Datum (ab heute oder bis 365 Tage zurück). Jede Einheit rechnet TSS und IF mit den Werten, die an ihrem Tag galten; ab dem neuesten Eintrag gelten die aktuellen Profilwerte.",
  "deutung": "Eine neue FTP verändert nicht rückwirkend die Belastung alter Fahrten – Fitness, Ermüdung und Form bleiben vergleichbar.",
  "quelle": "Allen & Coggan, Training and Racing with a Power Meter 2019"
 },
 {
  "id": "eigene_einheiten",
  "bereich": "Training",
  "kennzahl": "Eigene Einheiten (geschätzte Belastung)",
  "formel": "Selbst eingetragene Einheit im Plan: TSS = Stunden × IF² × 100 mit IF 0,65 (locker), 0,78 (mittel), 0,88 (hart); Kraft 30 / 45 / 60 je Stunde, Pilates & Yoga 15 je Stunde. Sie zählt in der Woche und der geplanten Last; in Fitness, Ermüdung und Form erst abgehakt – und nur, wenn die Uhr am selben Tag nicht dieselbe Sportart aufgezeichnet hat (mindestens die halbe Dauer, höchstens 15 min nötig), sonst zählt die Messung. Bein-Anteil je Sportart (Laufen 1, Rad 0,15, Schwimmen und Pilates & Yoga 0, Spielsport und Wandern 0,7, Klettern und Rudern 0,2, sonst 0,5). Eine harte eigene Einheit macht die harte Plan-Einheit am Tag davor und danach locker (ab heute).",
  "deutung": "So stimmen Woche, Belastung und Form auch mit Training, das nicht im Plan stand oder ohne Uhr war. Die Schätzung ist gröber als eine Messung – mit Uhr ist sie genauer.",
  "quelle": "Allen & Coggan, Training and Racing with a Power Meter 2019 · Foster et al., J Strength Cond Res 2001"
 },
 {
  "id": "laufband",
  "bereich": "Training",
  "kennzahl": "Laufband: Stufen und Daten",
  "formel": "Stufe (km/h auf dem Display) = 3600 ÷ Tempo in s/km. Locker = Tempo der ersten Schwelle + 30 s/km, sehr locker und Trabpausen + 60 s/km, mittel und zügig = Mitte zwischen Schwellentempo + 15 s und erster Schwelle, Schwelle = Schwellentempo, knapp darunter + 8 s/km, Intervalle = Schwellen-km/h × 1,08, Renntempo wie im Rennrechner. Ein Lauf gilt als Laufband-Lauf, wenn die Uhr ihn so aufzeichnet (Laufband, Indoor) oder du ihn markierst; mit der Distanz vom Display werden Kilometer und Tempo daraus gerechnet.",
  "deutung": "Mit 1 % Steigung kostet das Band etwa so viel wie Laufen draußen – ohne Steigung fehlt der Fahrtwind. Laufbänder sind unterschiedlich geeicht: Fühlt sich eine Stufe falsch an, gilt das Gefühl; deine eingetragenen Stufen stehen beim nächsten Mal im Plan. Das Tempo am Handgelenk ist auf dem Band eine Schätzung – ohne Distanz vom Display bleibt der Lauf aus Tempo-Vergleichen und Laufökonomie draußen, die Belastung (aus dem Puls) zählt voll.",
  "quelle": "Jones & Doust, J Sports Sci 1996 · Daniels, Daniels’ Running Formula 2014"
 },
 {
  "id": "leistungsprognose",
  "bereich": "Training",
  "kennzahl": "Deine Werte am Renntag",
  "formel": "Zuwachs g = Spanne × (1 − e^(−t/12)) × Umfang, t = Wochen seit Planstart bis zum Beginn des Taperings (ohne Rennen: Planende). Spannen je Trainingsstand – FTP: Einsteiger 8–18 %, Fortgeschrittene 4–9 %, Ambitionierte 1,5–5 %; Schwellentempo 5–12 / 3–7 / 1–4 %; CSS 4–10 / 2–6 / 1–3 %. Trainingsstand = gewähltes Niveau; im Profi-Modus dein eigener Stand aus dem Assistenten (der Plan selbst plant wie „Ambitioniert“). Umfang = √(geplant ÷ max(typisch, zuletzt trainiert)), begrenzt auf 0,5 bis 1,5; geplant = Ø Stunden pro Woche je Disziplin laut Plan bis zum Tapering (ohne Rennen), zuletzt trainiert = Ø der letzten 4 abgeschlossenen Wochen, typisch (h pro Woche, Rad / Laufen / Schwimmen): Einsteiger 2,5 / 2 / 1, Fortgeschrittene 4 / 3 / 1,5, Ambitionierte 6 / 4 / 2,5, mit nur einer Ausdauersportart × 1,4. Vom heutigen Wert aus zählt nur, was bis zum Tapering noch dazukommt. Die Spanne gilt, wenn du den Plan durchziehst (bis Version 57: unteres Ende × Plan-Treue); „so wie zuletzt“: Zuwachs × Plan-Treue der letzten 4 Wochen ÷ 0,9 (0,3 bis 1), beide Enden. „Dein Weg zum Renntag“: dieselbe Rechnung mit dem Montag jeder Woche als Ende, darunter die geplanten Stunden je Woche. Kraft-Effekt seit dem letzten Test: gesamt = (1 + Training) × (1 + Kraft) − 1, unten der mittlere, oben der große Effekt. Tempo als Geschwindigkeit: neues Tempo = Tempo ÷ (1 + g). VO2max folgt dem Trainingsanteil über die ACSM-Gleichungen (Rad 10,8 · W/kg + 7, Laufen 0,2 · m/min + 3,5; mit beiden der Mittelwert, ohne Kraft-Effekt). Fitness und Form am Renntag: CTL und TSB wie auf „Fitness & Form“, bis gestern aus deinem Training, ab heute aus der Belastung laut Plan. W/kg mit dem Referenzgewicht aus dem Profil, 5 km mit 106,5 % des Schwellentempos. Zielzeit mit dem Modell der Strecke wie auf dem Rennen-Blatt der Saison, sonst mit dem Rennrechner; daneben deine Zielzeit aus der Saison. Ein neuer Wert nach Planstart wird gegen den erwarteten Bereich zu seinem Datum eingeordnet.",
  "deutung": "Eine Orientierung, kein Versprechen: Wer neu einsteigt, legt viel zu, wer seit Jahren trainiert, nur noch wenige Prozent – und später weniger als am Anfang. Mehr Stunden bringen mehr, aber mit abnehmendem Ertrag; sehr viel kippt ins Gegenteil, darum höchstens das 1,5-Fache. Dieselben Werte rechnen die Rennen der Saison, die Streckenseite und die Vorlage „Am Renntag laut Plan“ im Rennrechner. Watt- und Tempovorgaben im Training bleiben bei deinen gemessenen Werten. Nach jedem Test rechnet die App mit dem neuen Wert weiter.",
  "quelle": "Jones & Carter, Sports Med 2000 · Bacon et al., PLoS One 2013 · Laursen & Jenkins, Sports Med 2002 · Wenger & Bell, Sports Med 1986 · Busso, Med Sci Sports Exerc 2003 · ACSM’s Guidelines for Exercise Testing and Prescription"
 },
 {
  "id": "sportart_ersetzen",
  "bereich": "Training",
  "kennzahl": "Sportart einer Einheit ersetzen",
  "formel": "Nur diese Einheit oder alle Einheiten dieser Sportart in der Woche ab heute. Die Rolle bleibt (Härte, lang, locker mit kurzen Reizen), der Typ folgt der neuen Sportart (z. B. Schwelle → Schwelle bzw. CSS, Intervalle → VO2max bzw. Sprints, lang → lang bzw. Ausdauer). Dauer: Rad → Laufen × 0,6, Rad → Schwimmen × 0,6, Laufen → Rad × 1,3, Laufen → Schwimmen × 0,9, Schwimmen → Laufen × 0,8, Schwimmen → Rad × 1,2; Laufen nie länger als der längste Lauf der Woche (sonst 75 min), Schwimmen nie länger als die längste Schwimmeinheit (sonst 60 min); Kraft 60 % (30–60 min), Pilates & Yoga 50 % (20–45 min). Ohne Laufen im Plan: Laufen und Gehen, locker, höchstens 45 min. Frei: Die Einheit fällt aus.",
  "deutung": "Der Wochenrhythmus bleibt – harte Tage hart, lockere locker. Laufen trifft Knochen und Sehnen stärker als Rad oder Schwimmen; deshalb wird ein Lauf als Ersatz kürzer, und die Bein-Last in der Prognose zeigt die Änderung.",
  "quelle": "Seiler, Int J Sports Physiol Perform 2010 · Gabbett, Br J Sports Med 2016 · Millet et al., Sports Med 2009"
  },
 {
  "id": "strecke_profil",
  "bereich": "Rennen",
  "kennzahl": "Höhenprofil einer Strecke",
  "formel": "Für beschriebene Strecken: bekannte Anstiege an ihrer Kilometerposition (Beginn, Länge, Höhe) als Stützpunkte, dazwischen linear interpoliert; fehlt zur veröffentlichten Gesamthöhe mehr als 15 %, werden kleine Wellen (2–4 m je Kilometer, zufällig aus einem festen Startwert) ergänzt, bis die Summe der Anstiege den Veranstalterwert trifft. Für schematische Strecken: Anzahl und Höhe der Hügel aus Tags (flach, hügelig, bergig) und Rundenzahl, geglättet, auf die veröffentlichten Höhenmeter skaliert. Anstiege = zusammenhängende Abschnitte über 2 % Steigung, innerhalb 1 km zusammengefasst, die fünf größten.",
  "deutung": "Das Profil ist eine Karte des Rennens, kein Vermessungsdokument: Lage und Größe der bekannten Berge stimmen, die kleinen Wellen dazwischen sind Platzhalter für die Summe. Für Prognose und Pacing zählt, wo die Höhenmeter liegen – nicht jeder einzelne Meter. Veranstalter verändern Strecken; es gilt die aktuelle Ausschreibung.",
  "quelle": "Streckenbeschreibungen der Veranstalter · Martin et al., J Appl Biomech 1998 (Radmodell) · Minetti et al., J Appl Physiol 2002 (Laufen am Berg)"
 },
 {
  "id": "strecke_prognose",
  "bereich": "Rennen",
  "kennzahl": "Prognose auf einer Strecke",
  "formel": "Schwimmen: CSS ÷ Mitte des Intensitätsbands der Distanz, × 1,01 (See 1,02, Meer 1,04, mit Strömung 0,9), ÷ 1,03 mit Neopren. Rad: Watt = FTP × Mitte des Rennbands; je Profilabschnitt Geschwindigkeit aus P·η = ½·ρ·CdA·v³ + (Crr·m·g·cos θ + m·g·sin θ)·v (Bisektion), bergauf bis +7 % mehr Leistung, bergab Rollenlassen mit Mindestleistung; NP aus den Abschnitten; windig +2 %. Laufen: VT1-Tempo ÷ Bandmitte, je Abschnitt × (1 + 3,5·Steigung) bergauf bzw. × max(0,92; 1 + 1,8·Gefälle) bergab, heiß +4 %. Wechsel aus der Distanzvorlage. Zielzeit: die Zielzeit des eingetragenen Hauptrennens, sonst das Langdistanz-Ziel aus dem Profil.",
  "deutung": "Die Prognose ist eine Rechnung aus deinen heutigen Werten – kein Versprechen. Sie zeigt, wie viel Luft eine Strecke zu deiner Zielzeit lässt und welche Disziplin am meisten kostet. Wind, Wechselzonen-Wege, Verpflegungsstopps und Renntag-Form fehlen bewusst; der Rennrechner lässt dich jede Annahme selbst setzen.",
  "quelle": "Martin et al., J Appl Biomech 1998 · Minetti et al., J Appl Physiol 2002 · Ely et al., Med Sci Sports Exerc 2007 (Hitze) · Chatard & Wilson, Med Sci Sports Exerc 2008 (Neopren)"
 },
 {
  "id": "profi_modus",
  "bereich": "Training",
  "kennzahl": "Profi-Modus im Trainingsplan",
  "formel": "Wochenstunden: Start bei deinem aktuellen Umfang, +10 % pro Belastungswoche bis zu deiner Zeit (17–30 h; je Ziel höchstens Langdistanz 30, Mitteldistanz 26, Olympische Distanz 22, Sprint 18, Radrennen 180 km 28, 90 km 24, Zeitfahren 40 km 20, 20 km 18, Duathlon 22/18, Grundlage 26, Schneller 22). Blockwoche: die letzte Belastungswoche vor einer Entlastung ab dem zweiten Zyklus, × 1,12, höchstens 15 % über deiner Zeit und 30 h; der Anstieg danach rechnet vom normalen Wert weiter. Laufbremse: erlaubte Laufminuten = aktueller Laufumfang (Schnitt der letzten 4 abgeschlossenen Wochen, mindestens 90 min) × 1,08 je Belastungswoche, Entlastung × 0,7, Taper wie der Umfang; was darüber ginge, geht zu 80 % aufs Rad und zu 20 % ins Schwimmen. Einheiten: Laufen bis 6, Rad bis 6, Schwimmen bis 5 pro Woche, insgesamt bis 2,5 je Trainingstag, höchstens 3 an einem Tag; harte Einheiten: Grundlage 2, Aufbau und Spitze 3; Kraft: Vorbereitung und Grundlage 2, sonst 1; lange Rad- und Schwimmeinheiten 10 % länger als bei „Ambitioniert“, lange Läufe nicht; Kohlenhydrate auf dem Rad 90–120 g pro Stunde, wenn im Profil nichts anderes steht.",
  "deutung": "Mehr Zeit bringt vor allem dann mehr, wenn sie locker ist – bei Ironman-Athleten hingen Gesamtzeit und Zeit im lockeren Bereich eng mit der Wettkampfzeit zusammen. Die Blockwoche ist eine geplante Überlastung, auf die immer eine Entlastung folgt; wer sich dauerhaft übernimmt, legt im Taper weniger zu und wird öfter krank. Die Laufbremse schützt Knochen und Sehnen. Darum nur mit dem Rad im Plan: Triathlon, Radsport, Duathlon oder Grundlage mit Rad.",
  "quelle": "Muñoz et al., IJSPP 2014 · Neal et al., J Sports Sci 2011 · Aubry et al., Med Sci Sports Exerc 2014 · Nielsen et al., J Orthop Sports Phys Ther 2014 · Podlogar et al., Eur J Appl Physiol 2022"
 },
 {
  "id": "fitness_konto",
  "bereich": "Training",
  "kennzahl": "Fitness-Konto einer Einheit",
  "formel": "Abrechnung des Tages, getrennt für Fitness und Müdigkeit: Stand danach = Stand am Vortag − Stand × k + TSS × k, mit k42 = 1 − e^(−1/42) ≈ 2,4 % (Fitness, CTL) und k7 = 1 − e^(−1/7) ≈ 13 % (Müdigkeit, ATL). „Diese Einheit“ ist ihre TSS × k, „Andere Einheiten“ die übrige TSS des Tages × k. Jede Zeile ist auf eine Stelle gerundet; der Stand danach ist die Summe der gezeigten Zeilen und kann um 0,1 vom Verlauf abweichen. Form am Morgen danach = Fitness − Müdigkeit nach dem Tag. Was bleibt: Beitrag n Tage später = TSS · k · (1 − k)^n, gezeigt für morgen (n = 0) und nach 1, 2, 4 und 6 Wochen (n = 6, 13, 27, 41), beide im selben Maßstab. Halbwertszeit: 7 · ln 2 ≈ 5 Tage (Müdigkeit), 42 · ln 2 ≈ 29 Tage (Fitness); mehr Fitness als Müdigkeit ab n = 15 – für jede Einheit gleich. Halten: Der Stand bleibt gleich, wenn die tägliche TSS im Schnitt dem Stand entspricht; die Woche zum Halten ist Stand × 7, verglichen mit der TSS von Montag bis Sonntag (bis heute).",
  "deutung": "Die Form deutet die App überall gleich: ab +15 sehr frisch, ab +5 frisch (ein guter Tag für Qualität), ab −10 ausgeglichen (normales Training), ab −25 hart trainiert (typisch im Aufbau), darunter sehr müde (locker oder frei). Die Zahlen sind Punkte des Modells, keine Prozent deiner Leistung; Schlaf, Hitze oder Infekte kennt das Modell nicht, und wie stark jemand auf Training anspricht, ist verschieden.",
  "quelle": "Banister et al., Aust J Sports Med 1975 · Allen & Coggan 2010"
 },
 {
  "id": "einheit_form",
  "bereich": "Training",
  "kennzahl": "Form der Einheit",
  "formel": "Jede Zeile des Ablaufs wird ein Abschnitt: Breite = Dauer (Schwimmen: Meter), Höhe = geplante Anstrengung – locker 0,45, zügig 0,62, Sweet Spot 0,74, Schwelle 0,82, Renntempo 0,78, hart 0,96, Test 1,0; Einrollen 0,34, Pausen 0,3, Ausrollen 0,3. Intervalle „n × Minuten“ mit Pausenlänge aus der Beschreibung; Steigerungen und Antritte als kurze Spitzen (0,92). Harte Abschnitte tragen die Farbe der Art, der Rest bleibt ruhig.",
  "deutung": "Die Form zeigt auf einen Blick, wie eine Einheit gemeint ist: ein flacher Block ist Grundlage, Zacken sind Intervalle, ein Anstieg am Ende ist Renntempo nach langer Vorarbeit. Höhen sind Verhältnisse, keine Prozent einer Leistung – der Zielbereich steht daneben.",
  "quelle": "Seiler, Int J Sports Physiol Perform 2010 · Allen & Coggan, Training and Racing with a Power Meter 2010"
 },
 {
  "id": "regler",
  "bereich": "Training",
  "kennzahl": "Regler: Einheit anpassen",
  "formel": "Haltepunkte von links nach rechts: Auslassen (die Einheit entfällt, nichts wird verschoben) · Regeneration (Lauf 30 min, Rad 45 min, Schwimmen 30 min Technik, Kraft 25 min leichte Aktivierung) · Leichter (Intervalle: zwei Drittel der Wiederholungen am unteren Ende des Zielbereichs, harte Intervalle höchstens an der Schwelle; lange Einheiten 80 % ohne Renntempo-Teile; Kraft ein Satz weniger) · Dauer oder Stufen bis zum Plan · darüber hinaus. Ausdauer: Minuten von der halben bis zur doppelten geplanten Zeit (mindestens 30 min länger möglich; Lauf 15–240 min, Rad 20–420 min, Schwimmen 15–150 min), in 5-, 10- oder 15-Minuten-Schritten – so, dass höchstens etwa 30 Haltepunkte entstehen und der Plan einer davon ist. Kraft: 20, 30, 45, 60, 75, 90 min; Pilates & Yoga: 10, 20, 30, 45 min. Intervalle: die Stufen des Hauptteils, wie der Plan ihn von Woche zu Woche steigert (z. B. 3 × 8 min → 3 × 10 min → 2 × 15 min); die Dauer geht mit dem Hauptteil – eine Stufe zurück nie länger, eine Stufe weiter nie kürzer als der Plan –, die lockeren Minuten drumherum lassen sich getrennt ändern. Links vom Plan sind die Haltepunkte nach geschätzter Belastung geordnet; was nicht mehr bringt als die Regeneration, entfällt. Gespeichert: Auslassen als „Frei“, Regeneration und Leichter als Variante, alles andere als Einstellung der Einheit (Minuten, Stufe, Schwerpunkt, Übungen).",
  "deutung": "Zu jeder Stellung stehen Dauer, geschätzte Belastung, Wirkung mit Belegstärke und die Woche mit und ohne diese Einstellung. „Heute nicht empfohlen“ erscheint, wenn Dreiklang heute zu weniger rät und du mehr wählst – oder bei Krankheitsgefühl und Schmerzen alles außer Pause und Regeneration. Die Belastung ist eine Schätzung aus Dauer und Art der Einheit; die echte kommt nach dem Training aus deinen Garmin-Daten.",
  "quelle": "Spiering et al., J Strength Cond Res 2021 · Mujika & Padilla, Sports Med 2000 · Van Hooren & Peake, Sports Med 2018 · Düking et al., J Sci Med Sport 2021 · Frandsen et al., Br J Sports Med 2025"
 },
 {
  "id": "wochen_ausgleich",
  "bereich": "Training",
  "kennzahl": "Wochen-Ausgleich",
  "formel": "Δ = Summe über alle Ausdauer-Einheiten der Woche, die du über den Regler eingestellt hast (mit eingeschaltetem Ausgleich): geschätzte TSS mit Einstellung − TSS laut Plan. Toleranz = max(25, 10 % der geplanten Wochen-TSS). Ist Δ um mindestens 10 Punkte größer als die Toleranz, wird der Überschuss abgebaut: Lockere Ausdauer-Einheiten an späteren Tagen (nicht hart, nicht lang, kein Test, kein Rennen, kein Koppeltraining, mindestens 30 min, nichts selbst Eingestelltes oder Ersetztes) werden gekürzt – zuerst in der Sportart mit dem größten Zuwachs, dann der Reihe nach –, je um höchstens ein Drittel (auf 5 min gerundet) und nie unter 20 min. Bleibt ein Rest, tragen ihn Montag bis Mittwoch der Folgewoche. Eine zurückgenommene Kürzung zählt als erledigt: Keine andere Einheit wird dafür kürzer.",
  "deutung": "Eine Leitplanke gegen Sprünge im Umfang, kein Grenzwert: Die 10 % sind eine Faustregel – ein Programm nach der 10-%-Regel senkte die Verletzungsrate in einer kontrollierten Studie nicht (Buist 2008), Sprünge über 30 % gingen bei Laufanfängern mit mehr Verletzungen einher (Nielsen 2014). Der Ausgleich lässt sich im Regler abschalten und an jeder gekürzten Einheit zurücknehmen. Was du auslässt oder kürzt, holt der Plan nicht nach. Einstellungen aus der Zeit vor Version 62 lösen keinen Ausgleich aus.",
  "quelle": "Nielsen et al., J Orthop Sports Phys Ther 2014 · Buist et al., Am J Sports Med 2008 · Gabbett, Br J Sports Med 2016"
 },
 {
  "id": "einheit_verlauf",
  "bereich": "Training",
  "kennzahl": "Verlauf einer Einheit: Abschnitte, Kilometer, Steigung",
  "formel": "Aus Garmins Messreihe (jede Sekunde, bei langen Einheiten alle 2–4 s): Tempo oder Leistung, Puls, Schrittfrequenz, Bodenkontakt, vertikale Bewegung, Schrittlänge, Höhe, Stamina und Leistungszustand – gespeichert verdichtet auf höchstens rund 800 Fächer von mindestens 4 s. Abschnitte: Tempo (Lauf) oder Leistung (Rad) über etwa 30 s geglättet und in zwei Gruppen getrennt (locker, hart). Intervalle sind die zusammenhängenden harten Stücke bei der Schwelle, bei der Länge und Takt am regelmäßigsten sind; kurze Lücken (Lauf 5 s, Rad 12 s) werden geschlossen, Stücke unter 10 s (Rad 25 s) verworfen. Ohne Intervalle: Tempoblöcke, Stufen, ein schnelles Ende, sonst Hälften. Kilometer: je voller Kilometer (Radfahrten über 30 km: je 5 km) Zeit, Puls, Steigung und Technik. Steigung an jedem Punkt: Höhenunterschied über die 30 m davor und danach. Fächer: steil bergab (unter −6 %), bergab (−6 bis −2 %), flach (−2 bis 2 %), bergauf (2 bis 6 %), steil bergauf (über 6 %) – je mit Zeit, Strecke, Tempo, Puls und Watt, gezeigt ab 45 s. Anstiege: Lauf ab 20 Höhenmetern auf mindestens 300 m, Rad ab 40 Höhenmetern auf mindestens 800 m, im Mittel mindestens 3 %. Eigener Bereich: dieselben Kennzahlen zwischen zwei frei gewählten Zeitpunkten.",
  "deutung": "Die „Erkenntnisse“ entstehen aus diesen Stücken: Gleichmäßigkeit und Trend der Intervalle, Erholung des Pulses in den Pausen, zu schneller Beginn, Hälften und Puls-Drift, Verhalten am Berg, Technik am Ende. Jede Erkenntnis nennt, wie sicher sie ist, und gilt für diese eine Einheit – aussagekräftig wird sie, wenn sie sich wiederholt. GPS-Tempo schwankt in Kurven und unter Bäumen; der Puls hinkt Tempowechseln um eine halbe bis ganze Minute hinterher.",
  "quelle": "Buchheit & Laursen, Sports Med 2013 · Townshend et al., Med Sci Sports Exerc 2010 · Daanen et al., Int J Sports Physiol Perform 2012 · Friel, The Triathlete’s Training Bible 2016"
 },
 {
  "id": "lauftechnik_profil",
  "bereich": "Training",
  "kennzahl": "Lauftechnik: Profil, Schwerpunkt, Check",
  "formel": "Profil: Läufe im Freien der letzten 84 Tage. Je Lauf Technikwerte je Tempo in Fächern von 15 s/km – nur gleichmäßiges Laufen in der Ebene (Steigung bis 2 %, Tempo innerhalb von 6 % des 30-s-Mittels), Fächer ab 3 Minuten. Trend: die letzten 4 Wochen gegen die 8 davor bei gleichem Tempo. Ermüdung: erstes gegen letztes Drittel bei gleichem Tempo (±4 %) in der Ebene, Läufe ab 35 Minuten. Schwerpunkt (automatisch, in dieser Reihenfolge): Schrittfrequenz, wenn sie beim lockeren Laufen mindestens 4 unter dem Ziel im Profil liegt (Standard 170) – Zwischenziel 3 bis 5 % über dem jetzigen Wert, höchstens das Ziel; „Wenn es lang wird“ ab 8 ms längerem Bodenkontakt oder 3 Schritten pro Minute weniger am Ende langer Läufe; Bodenkontakt ab 278 ms beim lockeren Laufen; Auf und Ab bei einem um 0,4 Prozentpunkte gestiegenen vertikalen Verhältnis; sonst Erhalten. Check nach dem Lauf: Anteil der lockeren, flachen Laufzeit mit Schrittfrequenz im Zielbereich; Vergleich bei gleichem Tempo mit dem Profil ab ±3 Schritten pro Minute oder ±8 ms.",
  "deutung": "Verglichen wird immer bei gleichem Tempo und nur mit dir selbst: Schneller laufen heißt von selbst mehr Schritte und kürzeren Bodenkontakt. Belegt ist, dass 5 bis 10 % mehr Schritte die Last an Knie und Hüfte senken; dass das Verletzungen verhindert, ist offen. Weniger Auf und Ab hängt mit besserer Ökonomie zusammen – ein Zusammenhang, kein Beweis, dass Umstellen schneller macht. Schweres Krafttraining und Sprünge verbessern die Laufökonomie. Laufband-Läufe bleiben außen vor.",
  "quelle": "Heiderscheit et al., Med Sci Sports Exerc 2011 · Lenhart et al., Med Sci Sports Exerc 2014 · Anderson et al., Sports Med Open 2022 · Folland et al., Med Sci Sports Exerc 2017 · Moore, Sports Med 2016 · de Ruiter et al., Eur J Sport Sci 2014 · Llanos-Lagos et al., Sports Med 2024 · Apte et al., Front Physiol 2021"
 },
 {
  "id": "zielzeiten",
  "bereich": "Rennen",
  "kennzahl": "Zielzeiten",
  "formel": "Je Distanz das Modell des Rennrechners auf flacher Strecke ohne Wind: Schwimmen aus der CSS, Rad aus FTP, Gewicht, CdA und Rollwiderstand (Martin 1998), Laufen aus dem Schwellentempo – jeweils mit dem Intensitätsband der Distanz. Stand heute = Mitte des Bands, Spanne = unteres bis oberes Ende. Lücke = Stand heute − Ziel. Was fehlt: der Faktor x, um den CSS-Tempo, FTP und Schwellentempo gemeinsam wachsen müssen, damit die Zeit passt. Hebel: Sekunden für 1 % mehr je Disziplin, beim Rad dazu 0,01 m² weniger CdA. Machbar: x − 1 gegen Spanne × (1 − e^(−Wochen ÷ 12)) mit den Spannen der Plan-Prognose je Trainingsstand – bis zum unteren Wert „realistisch“, bis zum oberen „ehrgeizig“, bis zum Anderthalbfachen „sehr ehrgeizig“, darüber „außer Reichweite“; die knappste Disziplin entscheidet. „An einem sehr guten Tag drin“: Das Ziel liegt im oberen Fünftel der heutigen Spanne. Zieltempo eines Laufs = Zielzeit ÷ Strecke, im Triathlon der Laufabschnitt bei gemeinsamem Faktor x.",
  "deutung": "Eine Rechnung aus Schwellenwerten, kein Versprechen: Strecke, Wetter, Verpflegung und Tagesform kommen dazu, und nach langer Vorbelastung zählt, wie gut deine Werte halten. Die Zieltempi stehen in den Renntempo-Einheiten des Plans und in der Analyse deiner Läufe.",
  "quelle": "Martin et al., J Appl Biomech 1998 · Jones & Carter, Sports Med 2000 · Bacon et al., PLoS One 2013"
 },
 {
  "id": "zyklus_modell",
  "bereich": "Gesundheit",
  "kennzahl": "Zyklus: Tag, Vorhersage, Phasen",
  "formel": "Zyklustag = Tage seit dem ersten Tag der letzten Periode + 1. Als Beginn zählt ein eingetragener erster Tag oder der erste Blutungstag nach mindestens 10 Tagen ohne Blutung; Schmierblutungen zählen nie. Erwartete Länge = Median der letzten bis zu 6 Zykluslängen (nur 15 bis 60 Tage), sonst deine Angabe oder 28. Spanne = kürzester bis längster dieser Zyklen, bei weniger als 2 Längen ± 3 Tage. Zweite Zyklushälfte = die letzten 14 Tage vor der erwarteten Periode; „kurz davor“ die letzten Tage, „offen“ ab 7 Tagen Verspätung.",
  "deutung": "Eine Schätzung aus dem Kalender. Den Eisprung legt sie nicht fest – die Zeit bis dahin schwankt stark, die danach weniger. Deshalb nennt Dreiklang keine fruchtbaren Tage und die Vorhersage als Spanne. Hinweise entstehen, wenn Einträge wiederholt außerhalb der üblichen Werte liegen (24 bis 38 Tage, bis 9 Tage Spanne, bis 8 Tage Blutung, 90 Tage ohne Periode, wiederkehrende Schmierblutung) – als Anlass zur ärztlichen Abklärung, nicht als Diagnose. Mit hormoneller Verhütung: keine Phasen, keine Hinweise zur Länge.",
  "quelle": "Bull et al., npj Digit Med 2019 · Munro et al., Int J Gynaecol Obstet 2018 · Gordon et al., J Clin Endocrinol Metab 2017 · Jain et al., Int J Gynaecol Obstet 2023"
 },
 {
  "id": "zyklus_tune",
  "bereich": "Erholung",
  "kennzahl": "Tune im Zyklus",
  "formel": "Je abgeschlossenem Zyklus von 21 bis 45 Tagen (höchstens die letzten 8): Mittel der 14 Nächte vor der nächsten Periode minus Mittel der Nächte davor, für ln(HRV) und Ruhepuls, je Hälfte mindestens 5 Nächte. Verschiebung V = Median über mindestens 2 Zyklen, begrenzt auf ± 0,3 ln und ± 6 Schläge. p = 14 / Zykluslänge (0,3 bis 0,7). Erwartete Abweichung einer Nacht: zweite Hälfte +(1 − p) · V, erste Hälfte −p · V. Für die z-Werte von Tune wird sie vom Messwert abgezogen; die Basis rechnet mit denselben bereinigten Nächten.",
  "deutung": "Tune vergleicht jede Nacht mit dem, was in ihrer Zyklushälfte bei dir normal ist – nicht mit dem Schnitt über den ganzen Zyklus. Angezeigt bleiben die Messwerte; in der Aufschlüsselung steht „Zyklus berücksichtigt“ mit Zyklustag und dem herausgerechneten Anteil. Unter zwei Zyklen mit Nachtdaten, mit hormoneller Verhütung oder ausgeschaltetem Schalter rechnet Tune unverändert. Ein Coach ohne die Freigabe „Körper & Ernährung“ bekommt die Zyklusdaten nicht – seine Ansicht rechnet den Tune dann ohne Zyklus und kann um wenige Punkte abweichen.",
  "quelle": "Sims et al., BMJ Open Sport Exerc Med 2021 · Shilaih et al., Sci Rep 2017 · Goodale et al., J Med Internet Res 2019"
 },
 {
  "id": "zyklus_plan",
  "bereich": "Training",
  "kennzahl": "Zyklus im Plan",
  "formel": "Beschwerden von heute, je Art 1 bis 3: „stark“ ab einer 3 oder Summe ≥ 6, „spürbar“ ab einer 2 oder Summe ≥ 3. Stark zählt in der Tagesanpassung wie eine rote Ampel, spürbar wie eine gelbe. Muster: Tage −3 bis +4 um die letzten 6 Periodenbeginne; ein Tag gilt als schwer, wenn er in mindestens 2 und mindestens der Hälfte der Zyklen mit Einträgen stark war. Liegt an einem solchen Tag der nächsten erwarteten Periode eine harte oder lange Einheit, steht im Plan ein Hinweis.",
  "deutung": "Der Plan folgt deinem Befinden, nicht der Phase: Dass eine Zyklusphase im Schnitt schwächer macht, ist kaum belegt, Beschwerden dagegen hängen mit ausgefallenem und geändertem Training zusammen. Die Anpassung ist ein Vorschlag – das Original bleibt einen Tipp entfernt –, und der Hinweis verschiebt nichts von selbst. Der Schalter „Im Plan berücksichtigen“ stellt beides ab.",
  "quelle": "McNulty et al., Sports Med 2020 · Colenso-Semple et al., Front Sports Act Living 2023 · Bruinvels et al., Br J Sports Med 2021"
 },
 {
  "id": "partner_stand",
  "bereich": "Werkzeuge",
  "kennzahl": "Partner: was geteilt wird",
  "formel": "Je Verbindung vier Schalter: Tune (Zahl, Zustand, Tag) · Schlaf & Erholung (Schlafdauer, Anteil am Bedarf, HRV und Ruhepuls der letzten Nacht mit Lage zur eigenen Basis: ab +0,5 Standardabweichungen „hoch“ bzw. „niedrig“, ab −0,5 umgekehrt, sonst „wie sonst“) · Aktivitäten (letzte 7 Tage, höchstens 8: Sportart, Name, Dauer, Strecke) · Zyklus (Tag, Hälfte, erwartete Periode, Beschwerden heute als „spürbar“ oder „stark“). Voreinstellung: Tune und Aktivitäten.",
  "deutung": "Der Server rechnet aus den freigegebenen Bereichen einen kleinen Stand und schickt nur diesen – nie Rohdaten, Check-ins, Plan, Gewicht oder Notizen. Jede Seite stellt ihre Freigaben selbst ein; sie gelten sofort. Reaktionen (Herz, Kommentar bis 300 Zeichen) liegen bei der Person, der sie gelten, und verschwinden mit der Verbindung. Mitteilungen nennen keinen Inhalt.",
  "quelle": "–"
 },
 {
  "id": "te_deutung",
  "bereich": "Training",
  "kennzahl": "Trainingseffekt in Worten",
  "formel": "Stufe = ganze Zahl des Werts der Uhr: 0 kein Nutzen · 1 gering · 2 erhaltend · 3 verbessernd · 4 stark verbessernd · 5 überlastend; die Lage in der Stufe als Drittel. Üblicher Rahmen des aeroben Werts je Art der Einheit: Erholung 1,0–1,9 · Grundlage 2,0–2,9 · lange Einheit 2,5–3,9 · Tempo und Renntempo 3,0–3,9 · Schwelle 3,0–4,4 · VO2max 3,5–4,9 · anaerob 2,5–4,4. Maßstab ist die geplante Einheit, ohne Plan der gemessene Hauptreiz. Bis zwei Zehntel neben dem Rahmen gilt als „knapp daneben“ und wird nicht gewertet. Liegt eine lockere Einheit in den ersten 8 Wochen nach einer Pause bis zu einen Punkt über dem Rahmen, heißt es „nach der Pause ein größerer Reiz“ statt „fordernder als üblich“. Vergleich mit deinen Einheiten derselben Sportart der letzten 84 Tage (ab 4 Einheiten: Anteil darunter, Median; bei gleichem Hauptreiz ab 3 Einheiten). Hinweise: anaerober Wert über dem Rahmen an lockeren Tagen; über dem Rahmen in den ersten 8 Wochen nach einer Pause oder ab 22 °C; unter 3 bei Einheiten ab 90 Minuten.",
  "deutung": "Eine Lesehilfe für die Zahl der Uhr, kein eigener Messwert: Die Rahmen sind aus Garmins Stufen abgeleitet, ein Zehntel Unterschied bedeutet nichts. Der Wert wächst mit Intensität und Dauer, bei lockerem Tempo aber nur langsam – lange lockere Einheiten bleiben deshalb oft unter 3. Er schätzt die Wirkung auf die maximale Sauerstoffaufnahme, nicht den Nutzen für Ausdauer und Haltbarkeit. Garmins Hauptnutzen und Meldungen stehen wörtlich daneben; ordnet Garmin anders ein als Dreiklang (das nach deinen Schwellen rechnet), sagt die Karte das. Bei Kraft sagt der Wert wenig – dort zeigt die App nur die Zahl.",
  "quelle": "Firstbeat, Training Effect 2014 · Firstbeat, Indirect EPOC Prediction 2005 · Garmin, Handbuch: Training Effect"
 },
 {
  "id": "wetter_einheit",
  "bereich": "Training",
  "kennzahl": "Wetter zur Einheit",
  "formel": "Nur wenn eingeschaltet. Der Browser fragt Open-Meteo nach Stundenwerten für den auf 0,1° gerundeten Startpunkt und seine Höhe: Einheiten der letzten 92 Tage über die Vorhersage-Schnittstelle (eine Abfrage je Rasterzelle für alle Einheiten ohne Wetter), ältere einzeln über das Archiv der Vorhersagen. Je Einheit: nach Überlappung gewichtete Mittel von Temperatur, gefühlter Temperatur, Taupunkt, Feuchte, Bewölkung, Strahlung und Druck; Wind als Vektormittel, Böen als Höchstwert, Niederschlag als Summe; dazu bis zu 16 Stundenpunkte (Temperatur, Wind, Richtung, Niederschlag), Sonnenaufgang, Sonnenuntergang und Minuten im Dunkeln. Der Server prüft jeden Wert auf plausible Grenzen, bevor er ihn zum Konto legt.",
  "deutung": "Wetter aus einem Modell für einen Rasterpunkt in deiner Nähe – keine Messung an deiner Strecke. Der Startpunkt kommt von Garmin und wird auf rund einen Kilometer gerundet gespeichert; an Open-Meteo geht er auf rund 10 km gerundet, ohne Konto und ohne Cookies. Ausschalten löscht die gespeicherten Wetterdaten. Ein Coach sieht Ort und Wetter einer Einheit, aber keine Koordinaten.",
  "quelle": "Open-Meteo.com (CC BY 4.0)"
 },
 {
  "id": "wetter_wirkung",
  "bereich": "Training",
  "kennzahl": "Wirkung des Wetters",
  "formel": "Laufen, Temperatur: WBGT im Schatten = 0,7 · Feuchtkugeltemperatur (Stull 2011, aus Temperatur und Feuchte) + 0,3 · Lufttemperatur; Tempoverlust 0,4 % je Grad über 15 °C und 0,3 % je Grad unter 7,5 °C. Wind auf der Strecke: Der Server legt beim Auswerten die Richtungen der Einheit als Verteilung über acht Himmelsrichtungen je Viertel der Zeit ab; gegen den Wind der jeweiligen Stunde ergibt das die Anteile von vorn (innerhalb von 60°), von hinten und von der Seite. Wind auf Körperhöhe = 0,5 · Wind in 10 m. Rad: Radmodell mit deiner Durchschnittsleistung, CdA, Gewicht und der Luftdichte der Einheit – Zeit mit Wind gegen Zeit ohne Wind bei gleicher Leistung; Luftdichte aus Temperatur, Druck und Feuchte gegen die Dichte deiner Rennrechnung, hochgerechnet auf die Radstrecke deines Ziels. Laufen, Wind: zusätzlicher Sauerstoffbedarf = k · (Anströmung² − Tempo²) mit k aus Pugh 1971 (2,0 l/min bei 18,5 m/s), bezogen auf den Bedarf deines Tempos.",
  "deutung": "Größenordnungen, keine Sekunden-Genauigkeit: Häuser, Wald und Täler verändern den Wind, in praller Sonne ist die Hitzelast höher als im Schatten, und die Prozentwerte zur Temperatur stammen aus Wettkämpfen. Im Training zeigt sich Wärme meist als höherer Puls bei gleichem Tempo. Die GPS-Spur selbst wird nicht gespeichert.",
  "quelle": "Mantzios et al., Med Sci Sports Exerc 2022 · Ely et al., Med Sci Sports Exerc 2007 (Hitze) · Stull, J Appl Meteorol Climatol 2011 · ISO 7243:2017 · Pugh, J Physiol 1971 · Martin et al., J Appl Biomech 1998 (Radmodell)"
 },
 {
  "id": "fazit_einheit",
  "bereich": "Training",
  "kennzahl": "Fazit einer Einheit",
  "formel": "Regeln, kein Modell. Richtig gemacht: Plan getroffen (derselbe Abgleich wie in „Geplant und gemacht“), locker geblieben (Einstufung des Einheiten-Checks), bei gleichmäßigen Ausfahrten ab 45 Minuten eine VI bis 1,05, Puls-Drift unter 5 % ab 60 Minuten, Erkenntnisse aus dem Verlauf mit gutem Urteil, Trainingseffekt im Rahmen der geplanten Einheit, Kohlenhydrate im Ziel, Effizienz mindestens 1,5 % über dem Median ähnlicher Einheiten, HRV und Ruhepuls am Morgen danach unauffällig, bis zu zwei Bestmarken. Nicht rund: härter als geplant, der harte Teil fehlt (außer bei einem Tune unter 50 am Morgen – dann zählt das Herausnehmen als richtig), Grauzone, Spitzen an einem lockeren Tag, VI über 1,10 (ab 10 % der Fahrzeit ohne Druck steht das Rollen als Grund dabei), Puls-Drift ab 8 %, Erkenntnisse mit Hinweis, Trainingseffekt mehr als zwei Zehntel über dem Rahmen an lockeren Tagen (nicht in den ersten 8 Wochen nach einer Pause; war die Einheit nach deinen Zonen locker, steht der Widerspruch dabei), Trainingseffekt mehr als zwei Zehntel unter dem Rahmen einer geplanten harten Einheit, zu wenig Kohlenhydrate, Effizienz mindestens 1,5 % darunter, deutliche Spuren am Morgen danach, Schmerz ab 3 von 10 im Check-in am Morgen danach oder am Morgen der Einheit (immer mit dem Rat, es ärztlich abklären zu lassen, wenn er bleibt – ab 5 von 10 wie im Check-in: Training pausieren und ärztlich abklären lassen. Bei Schmerz am Morgen danach, oder ab 5 von 10 schon am Morgen der Einheit, heißt die Kopfzeile „Schmerz geht vor“. Unauffällige HRV und Ruhepuls heißen nach Schmerz am Morgen danach „Kreislauf erholt“ statt „Gut verkraftet“, weil sie nichts über Muskeln, Sehnen und Knochen sagen. Bei Schmerz am Bein oder ohne Angabe der Stelle entfällt der Rat zu schwerem Krafttraining. War die Einheit die längste, härteste oder weiteste seit Wochen, steht das mit Schmerz am Morgen danach nicht als Bestmarke unter „richtig gemacht“, sondern als Zusammenhang beim Schmerz – mit dem Rat, den Umfang in kleineren Schritten zu steigern), deutlich einseitige Balance. Fürs Rennen: der Reiz der Einheit, bezogen auf dein nächstes A-Rennen; auf dem Rad die Zeit im Rennkorridor ab 10 Minuten, beim Laufen das Zieltempo, wenn der Schnitt höchstens 4 % daneben liegt. Nächstes Mal: ein Satz zu jedem Punkt, der nicht rund lief. Beibehalten: ein Satz zu jedem Punkt, der gut war. Was fehlt: Kohlenhydrate langer Einheiten, die Anstrengung auf der Uhr, der Morgen danach.",
  "deutung": "Das Fazit ordnet, was die Seite ohnehin gemessen hat – es erfindet nichts. Fehlt eine Messung, fehlt der Punkt und steht unter „Was noch fehlt“. Die Bedingungen (Wärme, Wind) stehen als Zusammenhang dabei, nicht als Urteil; bei der Effizienz zählen sie nur als Erklärung, wenn sie etwas gekostet haben. Ohne Plan gilt ein kleinerer Trainingseffekt nicht als Fehler: Zonen und Uhr sind zwei Maßstäbe. Reihenfolge und Zahl der Punkte sind Regeln der App.",
  "quelle": "–"
 },
 {
  "id": "leistung_detail",
  "bereich": "Leistung",
  "kennzahl": "Leistungszonen, Rennkorridor, Balance",
  "formel": "Zeit in sieben Zonen als Anteil der FTP (unter 55 · 55–75 · 75–90 · 90–105 · 105–120 · 120–150 · über 150 %), zugeordnet nach dem gleitenden 10-Sekunden-Mittel. Rennkorridor: Zeit mit dem 30-Sekunden-Mittel zwischen der unteren und oberen Grenze deines Renntempos (Profil), der längste Abschnitt am Stück (Lücken bis 20 s zählen mit), Zeit darunter und darüber. Ohne Druck: Anteil der Fahrzeit unter 10 Watt. Balance: Anteil links, gemittelt mit der Leistung als Gewicht (nur ab 30 Watt), dazu erstes gegen letztes Drittel. Laufen: Anteil der Bodenkontaktzeit links, Mittel und Drittel. Einstufung Laufen: bis 50,7 % ausgeglichen, bis 52,2 % leicht einseitig, darüber deutlich. Einstufung Rad: bis 2 Punkte neben 50 ausgeglichen, bis 5 leicht einseitig, darüber deutlich.",
  "deutung": "Die Zonen zeigen, womit die Zeit verging; für lange Rennen zählt der Korridor. Messgeräte an Kurbelstern oder Kettenblatt teilen die Umdrehung in zwei Hälften und können die Beine nicht trennen – ihre Balance ist ein Hinweis, kein Seitenvergleich. Die Grenzen beim Rad sind eine Einteilung der App, angelehnt an die in der Literatur beschriebene Streuung.",
  "quelle": "Allen & Coggan 2010 · Garmin, Handbuch: Balance der Bodenkontaktzeit · Carpes et al., Phys Ther Sport 2010"
 },
 {
  "id": "vo2_pause",
  "bereich": "Fitness-Alter",
  "kennzahl": "VO2max nach einer Pause",
  "formel": "Pause: mindestens zwei Kalenderwochen in Folge mit weniger als 60 Minuten Ausdauer (Laufen, Rad, Schwimmen); betrachtet wird die letzte abgeschlossene Pause der vergangenen 20 Wochen. Ihre Dauer: die trainingsfreien Tage zwischen der letzten Einheit davor und der ersten danach, auf Wochen gerundet (mindestens die Zahl der leeren Kalenderwochen); kurze Einheiten in der Pause unterbrechen sie nicht. Vor der Pause: Median der Schätzungen aus den 42 Tagen davor. Erste Einheiten danach: Median der ersten drei Schätzungen nach der Pause. Jetzt: Median der letzten 28 Tage. Anteil = jetzt ÷ vor der Pause. Dazu aus den Einheiten seit der Pause: Zeit in den Pulszonen 1 und 2, Minuten in Zone 4 und 5, Einheiten mit Garmins Hauptnutzen VO2max oder Anaerob.",
  "deutung": "Der Block erklärt, warum die Schätzung nach einer Pause schon mit lockerem Training steigt: Zuerst kommt zurück, was zuerst ging – Blutvolumen und Schlagvolumen. Die Ausdauer der Muskeln braucht länger und steckt nicht in der Zahl; dafür stehen Schwelle, Puls-Drift und Effizienz. Die Schätzung schmeichelt bei kühlem Wetter und bei höherem Ruhepuls nach der Pause. Die Kachel darüber zeigt den Median aus 90 Tagen und reagiert langsamer.",
  "quelle": "Coyle et al., J Appl Physiol 1984 · Coyle et al., J Appl Physiol 1986 · Mujika & Padilla, Sports Med 2000 · Swain & Franklin, Med Sci Sports Exerc 2002 · Helgerud et al., Med Sci Sports Exerc 2007 · Périard et al., Physiol Rev 2021"
 }
];

module.exports = { METHODEN };
