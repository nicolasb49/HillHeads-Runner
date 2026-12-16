# Fahrgefühl und Tricksteuerung

## Grundlage des Vergleichs

Auf dem Mac war *Alto’s Adventure – The Spirit of the Mountain* installiert. Nach der Einleitung war das Fenster für die UI-Steuerung nicht mehr erreichbar. Damit fehlen direkte Messungen von Flugzeit, Beschleunigung, Kamerabewegung und Landetoleranz im Original. Alle Zahlen unten beschreiben HillHeads.

[Team Alto](https://altosadventure.com/press/spiritofthemountain/) beschreibt für die Arcade-Fassung eine endlose Fahrt, prozedurales Gelände, Ein-Tasten-Tricks, miteinander kombinierbare Aktionen und Figuren mit unterschiedlichen Fähigkeiten. Der [Spielguide von iMore](https://www.imore.com/altos-adventure-tips-tricks-and-pointers-get-you-past-triple-backflip-and-more) erklärt Sprünge, Grinds, Multiplikatoren und Temposchübe im ursprünglichen Spiel. Einzelheiten des Guides können in der Mac-Fassung abweichen.

## Warum sich die Steuerung anders anfühlte

Bisher hatte ein Tastendruck am Boden zunächst nur das Board geduckt. Erst das Loslassen löste den Sprung aus. Ein Salto erforderte einen weiteren Druck. Dadurch musste man vor der Kuppe aufladen und anschließend zwei Eingaben koordinieren. Die entscheidende Änderung ist der Zeitpunkt, an dem das Board den Schnee verlässt.

| Situation | Entscheidung in HillHeads |
| --- | --- |
| Freie Abfahrt | Das Board rollt selbstständig. Die Hangneigung liefert Energie, Schneereibung und Luftwiderstand begrenzen das Tempo. |
| Schwung holen | Bergab mit ↓, rechter Maustaste oder der Pfeiltaste auf dem Bildschirm Druck aufbauen. Beim Loslassen bleibt der Impuls 360 ms für den Absprung am Gegenhang erhalten. Zu langes Halten bremst bergauf. In der Luft erhöht der Druck die Fallbeschleunigung. |
| Sprung | Der erste Druck löst den Absprung im nächsten Physikschritt aus. Selbst ein Klick zwischen zwei Bildern bleibt gespeichert. Die Leertaste im Hauptmenü startet nur die Runde. |
| Kurzer Tastendruck | In den ersten 140 ms bleibt das Board stabil. Ein kurzer Tap löst keine Rotation aus. |
| Gedrückt halten | Bei längerer Eingabe zieht die Figur die Beine an. Die Drehgeschwindigkeit nähert sich ohne Upgrade 0,85 Umdrehungen pro Sekunde. Nach jeder vollen Drehung bleibt das Board für 160 ms stabil. Weiterhalten leitet den nächsten Salto ein. |
| Landung | Der grüne Ring berücksichtigt die erwartete Restdrehung. Beim Loslassen innerhalb von ±0,155 Umdrehungen um einen vollen Salto richtet sich das Board aus. Jede Balance-Stufe erweitert das Fenster um 9°. Eine verfehlte Drehung beim Kontakt mit Schnee oder Rail beendet die Fahrt. |
| Rail | Die Oberkante fängt das Board nur beim Kreuzen von oben. Von unten ist sie durchlässig. Ein neuer Druck löst den nächsten Sprung aus. |
| Trickkette | Ein Salto auf die Rail hält die Kette offen. Ein weiterer Sprung verlängert sie. Erst der Schnee sichert Punkte, Münzprämie und Schub. Ein Sturz löscht nur die offene Kette und beendet die Fahrt. |
| Tempo | Eine gute Landung gibt einen kurzen Impuls. Bis zu drei Sekunden lang wirkt zusätzlich Vortrieb am Boden. Das hilft beim nächsten Absprung. Die goldene Geschwindigkeit und die Spur markieren diesen Zeitraum. |

## Zusammenspiel und Grenzen

Die Startposition eines Sprungs bestimmt, wie viel Zeit zum Drehen bleibt. Ein Gegenhang verkürzt die Flugbahn, ein abfallender Hang verlängert sie. Die Kamera blickt bei Tempo weiter voraus und zoomt zwischen rund 39 und 104 km/h stufenlos von 100 % auf 60 % heraus. Bei einem hohen Sprung begrenzt sie den Abstand zur Figur. Eine passende Flugrichtung bewahrt mehr Schwung als ein steiler Einschlag. Der Rotationsfehler entscheidet getrennt davon über den Sturz.

Die HillHeads-Wertung zählt 100 Punkte je Salto, 50 pro aktiv genutzter Rail und vier pro vollem Grind-Meter. Die Summe wird mit der Anzahl der Saltos und aktiven Rails multipliziert. Ein Salto, zehn Meter Grind und ein zweiter Salto ergeben 870 Punkte. Die Bestenliste bleibt nach Distanz sortiert. Trickpunkte und beste Kombo stehen im Rundenergebnis.

Die 50-Sekunden-Uhr bleibt die Grundlage der Runde. Die Lawine bildet die letzten zwölf Sekunden ab. Jede gewonnene Sekunde verschiebt ihre Front zurück. Die vier Landschaften wechseln alle 200 Meter mit einer Überblendung auf den letzten 50 Metern. Das Gelände läuft an den Übergängen durch und das Board behält seinen Schwung.

## Nachspielen

Auf der ersten Rampe etwa 1,67 Sekunden rollen lassen und dann abspringen. Für einen einfachen Salto rund 1,3 Sekunden halten und loslassen. Im Test mit Seed 42 gelingt die Landung bei 137 bis 207 Physikschritten Haltedauer, also etwa 1,14 bis 1,73 Sekunden. Für einen Doppelsalto rund 2,62 Sekunden halten. Loslassen nach 0,75 Sekunden führt zum Sturz. Diese Zeiten gelten für das Standardboard ohne Drehupgrade. Die automatisierten Tests prüfen zusätzlich das Überqueren von Kuppen, das Passieren unter einer Rail, die Zwischenlandung, den erneuten Absprung und das Verwerfen einer offenen Kombo.
