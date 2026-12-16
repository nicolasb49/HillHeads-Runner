# Fahrtests und Integration

Die Messung verwendet `node scripts/balance.mjs` mit Seeds 0 bis 99, 120 Schritten pro Sekunde und einer Eingabe alle 100 ms. Zum Vergleich dient der Stand `ec8deb6` mit dem unveränderten Fahrverhalten von `f48b97c`. Der Test beginnt unmittelbar nach dem Startsignal. Jede Zeile zeigt Mittelwerte pro Fahrt, die beiden letzten Spalten Mittelwerte pro Sprung. Höhe meint den größten vertikalen Abstand zum Schnee. Das Tempo ist die mittlere Bahngeschwindigkeit einschließlich der vertikalen Bewegung.

| Fahrweise | Bisher m | Jetzt m | Dauer s | km/h | Sprünge | Perfekt | Bonus s | Flug s | Höhe m |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Rollen | 462 | 529 | 50 | 43 | 0 | 0 | 0 | 0 | 0 |
| Dauerhaft halten | 498 | 566 | 50 | 46 | 0 | 0 | 0 | 0 | 0 |
| Bei Abwärtsbewegung drücken | 1300 | 1308 | 87,91 | 63 | 44,90 | 19,60 | 37,91 | 0,78 | 2,22 |
| Früh sinken | 1679 | 1831 | 115,87 | 67 | 67,05 | 34,05 | 65,87 | 0,69 | 2,01 |
| Spät sinken | 1129 | 1075 | 75,75 | 60 | 34,64 | 13,22 | 25,75 | 0,84 | 2,30 |
| Bergauf drücken | 421 | 452 | 50 | 37 | 0 | 0 | 0 | 0 | 0 |
| Hang 50 ms voraus lesen | 1170 | 1134 | 77,92 | 62 | 37,13 | 14,41 | 27,92 | 0,81 | 2,36 |

Der Test verlangt für rhythmisches Fahren mindestens die doppelte Distanz beider passiven Fahrweisen. Das Verhältnis zur stärkeren liegt bei 2,31. Die Flugzeit stieg dabei von 0,67 auf 0,78 Sekunden, die Höhe von 1,05 auf 2,22 Meter. Die Simulation bewertet die Steuerung. Ob sich die Änderung für Menschen besser anfühlt, bleibt eine Frage für Spieltests.

## Entscheidungen

- Die Abfahrt übernimmt das Prinzip eines stetigen Gefälles aus #6. Die lokale Hügelform überlagert 4,5 % Gefälle. Die 30 % aus dem Prototyp begünstigten passives Fahren. Der Periodizitätstest misst darum die Hügelform nach Abzug des Gefälles. Ein zusätzlicher Test kontrolliert die absolute Höhe.
- Die Landung federt bis zu 240 ms nach. Die Winkeltoleranz sinkt von 0,63 auf 0,44 Radiant. Perfekte Landungen geben bis zu zwei Sekunden und einen Geschwindigkeitsimpuls. Ein Fehler beendet die Serie. Die Uhr bleibt die einzige Abbruchbedingung.
- Die Kamera aus #18 und #24 folgt dem lokalen Relief. Die Oberfläche und das Startsignal orientieren sich an #22. Die Gondeln stammen aus #11, die optische Rückmeldung für Schub greift #14 auf. Der Shop aus #7 enthält ausschließlich kosmetische Artikel. Direktsprung, manuelle Tricks, Zusatzsteuerung, Pflichtkollisionen, Rails, separate Trickwertung und Leistungsupgrades entfallen.
- In `src/game/descent.ts` steuern die Standardwerte für `avalanche`, `bells`, `ice` und `flips` die Zusätze einzeln. Der zweite Parameter von `Terrain` schaltet die erweiterten Rampen. Alle fünf sind aktiv. Bei reduzierter Bewegung entfällt die sichtbare Drehung. Die Flugvorschau prüft 66 Ticks mit maximalem Sinken, bevor eine Drehung von 460 ms beginnt.
- Eine simulierte Referenzfahrt legt Sammelobjekte bis 80 m voraus. Die Eisspur erhöht das Bodentempo einmalig um höchstens 5,5 %. Bei einer mittleren Bilddauer über 24 ms in 45 aktiven Frames reduziert die Szene die Zeichenauflösung stufenweise bis auf 76 %. Eingaben und Simulation behalten ihre Auflösung.

## Browserprüfung

Chromium mit 1440 × 900, 1280 × 720, 390 × 844, 320 × 640 und 844 × 390. Start, Zeitstopp, Leertaste, Maus, emuliertes Touch, Pause, Fokusverlust, Neustart, Shop und Neuladen wurden geprüft. Die vollständigen Fahrten liefen beschleunigt mit gesteuerten Eingaben. Für die Fotofunktion diente ein lokales Testbild. Seed 0 zeigt bei rhythmischer Eingabe einen Salto um 98 m. Die Offline-Datei wurde separat über file:// gestartet. Echte Touch-Hardware und eine subjektive Klangbewertung stehen aus.
