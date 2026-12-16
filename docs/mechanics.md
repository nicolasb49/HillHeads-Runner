# Fahrgefühl und Tricksteuerung

## Grundlage des Vergleichs

In der laufenden Mac-Fassung von *Alto’s Adventure – The Spirit of the Mountain* war die erste Abfahrt sichtbar. Die Figur fuhr ohne aktive Beschleunigung links im Bild, mit viel freier Strecke vor sich. Der Zugriff auf das Spielfenster brach beim erneuten Start ab. Aus dieser Beobachtung lassen sich keine exakten Flugzeiten, Drehgeschwindigkeiten oder Kräfte ableiten. Alle Werte hier gelten für HillHeads.

[Team Alto](https://altosadventure.com/press/spiritofthemountain/) beschreibt für die Arcade-Fassung eine endlose Fahrt, prozedurales Gelände, Ein-Tasten-Tricks, miteinander kombinierbare Aktionen und Figuren mit unterschiedlichen Fähigkeiten. Der [Spielguide von iMore](https://www.imore.com/altos-adventure-tips-tricks-and-pointers-get-you-past-triple-backflip-and-more) erklärt Sprünge, Grinds, Multiplikatoren und Temposchübe im ursprünglichen Spiel. Einzelheiten des Guides können in der Mac-Fassung abweichen.

## Die Abfahrt in HillHeads

Die Fahrt beginnt mit der Auswahl von „Abfahrt“. Beim Drücken springt das Board sofort ab. Ein kurzer Tipp reicht für einen Sprung über Holzstapel und Steine. Eine Eingabe bis zu 90 ms vor dem Aufsetzen kann den nächsten Sprung auslösen, wenn die Figur schon passend zur Landung ausgerichtet ist. Eine durchgehaltene Taste löst keinen zweiten Sprung aus.

Der Höhenverlust treibt das Board an. Der Hang ist weitgehend befahrbar, ohne dass jede kleine Kuppe einen Sprung auslöst. Nur an schnellen, steilen Kanten lässt der Anpressdruck so weit nach, dass die Figur von selbst abhebt. Beim aktiven Sprung bestimmen Tempo, Neigung und die Form der nächsten Kante den Absprungwinkel. An einer steilen Wand lenkt die Figur einen Teil ihres Schwungs nach oben. Die Physik läuft in 120 Schritten pro Sekunde.

Für zusätzlichen Schwung hältst du den Doppelpfeil, ↓ oder die rechte Maustaste bergab und lässt in der Mulde los. Dieselbe Eingabe duckt die Figur unter einem Tor. Im Flug erhöhen der Doppelpfeil und die rechte Maustaste die Fallbeschleunigung auf das 1,85-Fache. Ein neuer Druck auf ↓ im Flug löst einen Rocket aus.

Saubere Landungen nehmen mehr Tempo in den nächsten Hang mit. Die Höchstgeschwindigkeit liegt bei 216 km/h. Ab 99 km/h beim Absprung verkürzt das Spiel die Flugkurve, damit die nächste Landung auch bei hohem Tempo erreichbar bleibt. Besonders steile Kicker begrenzen zusätzlich die Höhe über dem mittleren Gefälle. Die Vorhersage des Landepunkts verwendet dieselbe Bewegungsgleichung wie der Flug.

### Tricks

Während der ersten 145 ms nach dem Absprung kannst du die Taste für einen einfachen Sprung loslassen. Hältst du sie weiter gedrückt, zieht die Figur die Beine an und dreht schneller, wenn sie kopfüber ist. Bleibt die Taste gedrückt, greift sie ans Board und dreht nach dem ersten Salto weiter.

Lässt du los, öffnet sich die Figur und bremst die Rotation. Ein erneuter Druck setzt sie fort. Nur ein annähernd ausgerichtetes Board stabilisiert sich selbst. Beim Aufsetzen beträgt der Spielraum rund 56° in beide Richtungen. Jede Stufe Balance erhöht ihn um 9°. Eine verfehlte Drehung beendet die Abfahrt auch dann, wenn noch Zeit übrig ist.

Ein [Lichtbogen am Board](release.png) und ein hoher Ton markieren den Moment zum Loslassen. Das Spiel prüft, ob der aktuelle Winkel und die bis zum Stillstand erwartete Restdrehung in den Landebereich passen. Der Hinweis gilt für die laufende Drehung. Ob Zeit für eine weitere bleibt, hängt von Flugbahn, Hindernissen und Seilen ab.

Das Drehupgrade erhöht die Drehgeschwindigkeit um 15 Prozent pro Stufe. Die Figur öffnet sich auch schneller und drosselt die Rotation stärker, wenn die Füße unter den Körper kommen. Beim ersten Testsprung liegt das Zeitfenster ohne Upgrades bei rund 0,32 Sekunden und mit maximalem Drehupgrade ohne zusätzliche Balance bei rund 0,26 Sekunden.

### Kombinationen

Mit ← greifst du ans hintere Boardende, mit → ans vordere. ↑ löst einen Method aus und ↓ im Flug einen Rocket. Ein kurzer Druck genügt. Die ersten drei Richtungen lösen am Boden gleich den passenden Sprung aus. Ein Griff braucht 0,1 Sekunden, bis er zählt. Für das Ausstrecken vor der Landung reserviert das Spiel weitere 0,1 Sekunden. Wenn du früh die Richtung wechselst, merkt sich das Spiel die nächste Pose. Die Drehung mit der Leertaste läuft unabhängig davon weiter.

| Aktion | Grundpunkte | Beitrag zum Multiplikator |
| --- | --- | --- |
| Salto | 100 | Je Drehung +1 |
| Automatischer Indy | 45 | Kein eigener Faktor, entfällt bei einem gewählten Grab |
| Gewählter Grab | 65 | Je verschiedener Richtung +1 |
| Trick im Ring | 100 | Je Ring +1 |
| Aktiver Grind | 50 plus 4 je vollem Meter | Je Grind +1 |

Beim Aufsetzen im Schnee multipliziert das Spiel die Grundpunkte mit der Summe der Faktoren. Ein Doppelsalto mit Indy ergibt 490 Punkte. Ein Backflip mit Method ergibt 330 Punkte. Auf einem Seil bleibt die Kette offen. Wenn du stürzt, verfällt sie.

Ein Ring zählt, wenn du ihn während einer Drehung oder eines ausgeführten Grabs durchquerst. Bei der Landung bringt jeder Ring drei Münzen und jede gewählte Richtung eine Münze zusätzlich. Eine verpasste Ringdurchfahrt kostet nichts.

### Strecken und Rückmeldung

Nach dem ersten Holzstapel und der Glocke mischt der Generator jeweils sechs Herausforderungen. Er prüft die lokale Neigung und lässt vor den Seilen Platz. Treffer kosten 1,5 Sekunden und bremsen das Board. Während des Temposchubs kannst du Hindernisse durchbrechen. Landungen verlängern die Uhr auf höchstens 50 Sekunden. Mit der Strecke sinkt der Zeitbonus.

Die Lawine zeigt die letzten zwölf Sekunden an. Alle 200 Meter beginnt ein anderes Gebiet. Die Landschaft geht auf den letzten 50 Metern in das nächste Gebiet über. Die Kamera lässt bei hohem Tempo und in der Luft mehr Raum für die nächste Landung. Das Spiel speichert Münzen, Fotos, Ausrüstung und Rekorde im Browser.

### Reproduzierbare Testfahrt

Öffne im Entwicklungsserver `/?seed=42` mit der Grundausrüstung. Die Zeiten beginnen mit der Auswahl von „Abfahrt“.

| Start des Sprungs | Gedrückt halten | Ergebnis |
| --- | --- | --- |
| 1,66 s | 1,135 s | Ein Salto mit Grab, 145 Punkte und alle neun Münzen des ersten Bogens |
| 1,66 s | 1,135 s, nach 0,3 s zusätzlich ↑ antippen | Backflip und Method, 330 Punkte |
| 1,35 s | 2,15 s | Zwei Saltos mit Grab und 490 Punkte |
| 1,60 s | 0,71 s | Drehung auf halber Strecke abgebrochen, Sturz bei der Landung |

Die Tests prüfen unter anderem das Loslassen in jedem Simulationsschritt des ersten angezeigten Fensters für alle Drehstufen, eine Korrektur mitten im Sprung, Überdrehen, Landungen auf Wimpelseilen und komplette Fahrten bis zum Ablauf der Zeit. Die Streckenauswahl über die URL steht nur im Entwicklungsmodus zur Verfügung.
