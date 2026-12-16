# Fahrgefühl und Tricksteuerung

## Grundlage des Vergleichs

Auf dem Mac war *Alto’s Adventure – The Spirit of the Mountain* installiert. Nach der Einleitung war das Fenster für die UI-Steuerung nicht mehr erreichbar. Damit fehlen direkte Messungen von Flugzeit, Beschleunigung, Kamerabewegung und Landetoleranz im Original. Alle Zahlen unten beschreiben HillHeads.

[Team Alto](https://altosadventure.com/press/spiritofthemountain/) beschreibt für die Arcade-Fassung eine endlose Fahrt, prozedurales Gelände, Ein-Tasten-Tricks, miteinander kombinierbare Aktionen und Figuren mit unterschiedlichen Fähigkeiten. Der [Spielguide von iMore](https://www.imore.com/altos-adventure-tips-tricks-and-pointers-get-you-past-triple-backflip-and-more) erklärt Sprünge, Grinds, Multiplikatoren und Temposchübe im ursprünglichen Spiel. Einzelheiten des Guides können in der Mac-Fassung abweichen.

## Warum sich die Steuerung anders anfühlte

Bisher hatte ein Tastendruck am Boden zunächst nur das Board geduckt. Erst das Loslassen löste den Sprung aus. Ein Salto erforderte einen weiteren Druck. Dadurch musste man vor der Kuppe aufladen und anschließend zwei Eingaben koordinieren. Die entscheidende Änderung ist der Zeitpunkt, an dem das Board den Schnee verlässt.

| Situation | Entscheidung in HillHeads |
| --- | --- |
| Freie Abfahrt | Das Board rollt selbstständig. Die Hangneigung liefert Energie, Schneereibung und Luftwiderstand begrenzen das Tempo. |
| Sprung | Der erste Druck löst den Absprung im nächsten Physikschritt aus. Selbst ein Klick zwischen zwei Bildern bleibt gespeichert. Die Leertaste im Hauptmenü startet nur die Runde. |
| Kurzer Tastendruck | In den ersten 140 ms bleibt das Board stabil. Ein kurzer Tap löst keine Rotation aus. |
| Gedrückt halten | Bei längerer Eingabe zieht die Figur die Beine an. Die Drehgeschwindigkeit nähert sich ohne Upgrade 1,12 Umdrehungen pro Sekunde. Nach dem Loslassen dreht sie etwas weiter. |
| Landung | Der grüne Ring berücksichtigt die erwartete Restdrehung. Entscheidend ist die tatsächliche Ausrichtung beim Kontakt. Wer zu spät mit der Drehung beginnt, kann trotz grüner Prognose vorher aufkommen. |
| Rail | Die Oberkante fängt das Board nur beim Kreuzen von oben. Von unten ist sie durchlässig. Ein neuer Druck löst den nächsten Sprung aus. |
| Trickkette | Ein Salto auf die Rail hält die Kette offen. Ein weiterer Sprung verlängert sie. Erst der Schnee sichert Punkte, Münzprämie und Schub. Ein Sturz löscht nur die offene Kette und beendet die Fahrt. |
| Tempo | Eine gute Landung gibt einen kurzen Impuls. Bis zu drei Sekunden lang wirkt zusätzlich Vortrieb am Boden. Das hilft beim nächsten Absprung. Die goldene Geschwindigkeit und die Spur markieren diesen Zeitraum. |

## Zusammenspiel und Grenzen

Die Startposition eines Sprungs bestimmt, wie viel Zeit zum Drehen bleibt. Ein Gegenhang verkürzt die Flugbahn, ein abfallender Hang verlängert sie. Die Kamera blickt bei Tempo weiter voraus. Bei einem hohen Sprung begrenzt sie den Abstand zur Figur. Eine passende Flugrichtung bewahrt mehr Schwung als ein steiler Einschlag. Der Rotationsfehler entscheidet getrennt davon über den Sturz.

Die HillHeads-Wertung zählt 100 Punkte je Salto, 50 pro aktiv genutzter Rail und vier pro vollem Grind-Meter. Die Summe wird mit der Anzahl der Saltos und aktiven Rails multipliziert. Ein Salto, zehn Meter Grind und ein zweiter Salto ergeben 870 Punkte. Die Bestenliste bleibt nach Distanz sortiert. Trickpunkte und beste Kombo stehen im Rundenergebnis.

HillHeads behält die 50-Sekunden-Uhr mit Zeitgewinn, Fotofiguren und kaufbaren Upgrades. Ein ruhiger Lauf endet deshalb auch ohne Sturz. Die Referenz bietet weitere Herausforderungen wie Abgründe, Verfolgungen, Figurenfähigkeiten und spezielle Flugausrüstung. Diese Systeme sind in HillHeads nicht umgesetzt.

## Nachspielen

Für den ersten Doppelsalto etwa 1,67 Sekunden rollen lassen, dann rund 1,91 Sekunden durchgehend drücken und loslassen. Für einen absichtlichen Sturz am gleichen Absprung nach etwa 0,58 Sekunden loslassen. Diese Zeiten gelten für das Standardboard ohne Drehupgrade. Die automatisierten Tests prüfen zusätzlich das Überqueren von Kuppen, das Passieren unter einer Rail, die Zwischenlandung, den erneuten Absprung und das Verwerfen einer offenen Kombo.
