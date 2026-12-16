# Fahrgefühl und Tricksteuerung

## Grundlage des Vergleichs

Auf dem Mac war *Alto’s Adventure – The Spirit of the Mountain* installiert. Nach der Einleitung war das Fenster für die UI-Steuerung nicht mehr erreichbar. Damit fehlen direkte Messungen von Flugzeit, Beschleunigung, Kamerabewegung und Landetoleranz im Original. Alle Zahlen unten beschreiben HillHeads.

[Team Alto](https://altosadventure.com/press/spiritofthemountain/) beschreibt für die Arcade-Fassung eine endlose Fahrt, prozedurales Gelände, Ein-Tasten-Tricks, miteinander kombinierbare Aktionen und Figuren mit unterschiedlichen Fähigkeiten. Der [Spielguide von iMore](https://www.imore.com/altos-adventure-tips-tricks-and-pointers-get-you-past-triple-backflip-and-more) erklärt Sprünge, Grinds, Multiplikatoren und Temposchübe im ursprünglichen Spiel. Einzelheiten des Guides können in der Mac-Fassung abweichen.

## Die Abfahrt in HillHeads

Der Takt eines Hügels bestimmt die Eingabe. In der Abfahrt baut Druck auf das Board Tempo auf. Das Loslassen in der Mulde löst den Sprung aus. Ein kurzer Tipp genügt für ein kleines Hindernis. Am Boden gibt es keinen getrennten Sprungknopf. Die Figur duckt sich auch dann, wenn du ein niedriges Tor durchfährst.

Die Hangneigung liefert Energie. Die Simulation berücksichtigt Schneereibung, Anpresskraft und quadratischen Luftwiderstand. Auf schnellen, engen Rampen kann sich die Streckbewegung beim Absprung um bis zu 240 ms verlängern. Das verhindert, dass das Board sofort an der Kante hängen bleibt. Beim Landen federn die Beine bis zu 380 ms ein. Du kannst direkt wieder abspringen. Die Physik läuft mit 120 Schritten pro Sekunde, die Kamera interpoliert dazwischen.

### Tricks

Eine Eingabe in der Luft startet einen Salto. Die Figur zieht die Beine an, dreht in der Mitte schneller und öffnet sich vor der Landung. Beim Standardboard dauert das 1,16 Sekunden. Weiterhalten fügt einen Indy Grab hinzu. Ein zusätzlicher Tipp im letzten Viertel der Drehung merkt einen weiteren Salto vor. Damit entscheidest du bewusst, ob du das Risiko eingehen willst. Mit dem Drehupgrade steigt die Drehgeschwindigkeit um 15 Prozent pro Stufe.

Der goldene Hinweis für einen Salto folgt einer vorausberechneten Flugbahn bis zum Kontakt mit Schnee, Seil oder einem Hindernis. Der Hinweis gilt für die aktuelle Flugbahn. Drückst du beim Fliegen ↓, steigt die Fallbeschleunigung auf das 1,85-Fache und die Vorhersage ändert sich. Eine unvollständige Drehung außerhalb der Toleranz von rund 56° beendet den Lauf. Jede Balance-Stufe erweitert die Toleranz um 9°.

Ein Salto zählt 100 Punkte. Ein Indy Grab bringt einmal pro Trickkette 45 Punkte. Ein aktiv genutztes Seil zählt 50 Punkte plus vier pro vollem Grind-Meter. Die Summe wird mit der Anzahl der Saltos und aktiven Seile multipliziert. Ein Doppelsalto mit Grab ergibt 490 Punkte. Landest du auf einem Seil, bleibt die Kette bis zum nächsten Schneekontakt offen. Bei einem Sturz verfällt die offene Kette.

### Strecken und Rückmeldung

Nach dem ersten Holzstapel und der Glocke mischt der Generator jeweils sechs Herausforderungen. Er prüft die lokale Neigung und lässt vor den Seilen Platz. Treffer kosten 1,5 Sekunden und bremsen das Board. Während des Temposchubs kannst du Hindernisse durchbrechen. Landungen verlängern die Uhr auf höchstens 50 Sekunden. Mit der Strecke sinkt der Zeitbonus.

Die Lawine zeigt die letzten zwölf Sekunden an. Alle 200 Meter beginnt ein anderes Gebiet. Die Landschaft geht auf den letzten 50 Metern in das nächste Gebiet über. Die Kamera lässt bei hohem Tempo und in der Luft mehr Raum für die nächste Landung. Das Spiel speichert Münzen, Fotos, Ausrüstung und Rekorde im Browser.

### Reproduzierbare Testfahrt

Starte im Entwicklungsserver mit `/?seed=42`. Wähle „Abfahrt“, halte die erste Abfahrt ungefähr 1,25 Sekunden und lass los. Drücke nach rund 0,1 Sekunden Flugzeit für eine halbe Sekunde, um den ersten Salto mit Grab zu machen. Tippe ungefähr 1,2 Sekunden nach Beginn des ersten Saltos noch einmal. Das Board landet nach zwei Drehungen. Ein erster Salto erst 0,6 Sekunden vor Bodenkontakt führt dagegen zum Sturz.

Die automatisierten Tests prüfen das gesamte angezeigte Absprungfenster der ersten Mulde auf sechs Strecken, die Münzlinie, verfehlte Drehungen, Seilenden, Tore, Schanzen und das Verhalten bei Abbrüchen. Die zusätzliche Streckenauswahl über die URL steht nur im Entwicklungsmodus zur Verfügung.
