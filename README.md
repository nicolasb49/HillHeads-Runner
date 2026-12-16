# HillHeads

Ein 2D-Snowboardspiel für Desktop und Smartphone. Die Piste entsteht bei jeder Abfahrt neu und hat keine Ziellinie. Du startest mit 50 Sekunden. Lande im passenden Winkel auf einem abfallenden Hang, um Tempo und bis zu zwei Sekunden zurückzugewinnen.

![Startmenü von HillHeads mit Snowboarder und Bergpanorama](docs/hillheads.png)

## Lokal starten

Du brauchst Node.js 24 und pnpm 11. Falls pnpm fehlt, kannst du es mit `npm install --global pnpm@11` installieren.

```sh
git clone https://github.com/nicolasb49/HillHeads-Runner.git
cd HillHeads-Runner
pnpm install --frozen-lockfile
pnpm dev
```

Öffne die von Vite ausgegebene Adresse, normalerweise [localhost:5173](http://localhost:5173/). Für den Test auf einem Smartphone im selben vertrauenswürdigen WLAN starte Vite mit `pnpm dev --host` und öffne die angezeigte Netzwerkadresse auf dem Telefon.

## Erste Abfahrt

1. Wähle **Abfahrt**. Erst deine erste Fahreingabe startet die Uhr. Mit der Leertaste kannst du auch direkt vom Startbild aus losfahren.
2. **Halte bergab gedrückt.** Nutze die Leertaste, die linke Maustaste oder einen Finger auf der Spielfläche.
3. **Lass in der Talsohle los.** Die goldenen Pfeile helfen dir beim Timing. Das Board nimmt den Schwung mit auf die nächste Kuppe. Mit ausreichend Geschwindigkeit hebst du ab.
4. **Drücke im Flug erneut**, um schneller zu sinken. Ziele auf die abfallende Seite des nächsten Hügels. Je besser dein Flugwinkel zum Hang passt, desto weniger Tempo verlierst du.

Auf kurzen, steilen Hügeln lohnt es sich oft, schon vor dem höchsten Punkt des Sprungs wieder zu drücken. So triffst du den kurzen Gegenhang. Wenn die nächste Abfahrt weit ausläuft, lass das Board länger gleiten. Auf flachen Talböden kannst du mit dem Loslassen bis kurz vor den Anstieg warten.

Eine perfekte Landung bringt einen Stern und Bonuszeit bis zum Maximum von 50 Sekunden. Mehrere perfekte Landungen in Folge bilden eine Serie. Auf den ersten 900 Metern werden die steilsten Rampen anspruchsvoller, die Täler tiefer und der zulässige Landewinkel enger. Das Höchsttempo am Boden steigt von rund 81 auf 90 km/h.

Auf einigen Hügelpaaren reicht der Schwung für beide Kuppen. Bei hohen Sprüngen macht die Figur automatisch einen Salto, wenn bis zur Landung genug Zeit bleibt. Du kannst im Flug jederzeit drücken. Die Drehung hat keinen Einfluss auf die Wertung.

![Sprung über eine Hügelkette](docs/salto.png)

Alle 200 Meter wechselst du zwischen Alpenglühen, Eisfjord, Polarlicht und Goldgrat. Die letzten 50 Meter jedes Abschnitts zeigen schon Farben des nächsten Gebiets. Die Lawine am linken Bildrand zeigt die letzten zwölf Sekunden an. Gewonnene Zeit hält sie auf Abstand. Die Fahrt endet erst bei null Sekunden.

![Lawine und Glocke unter dem Polarlicht](docs/polarlicht.png)

Münzbögen zeigen mögliche Flugbahnen. Eine Glocke bringt fünf Münzen, eine blaue Eisspur gibt dir am Boden kurz Schwung. Verpasste Ziele kosten nichts. Im [Shop](docs/shop.png) kannst du zwei Outfits und zwei Boards anprobieren, kaufen und ablegen. Alle Figuren teilen sich das Guthaben und die Käufe. Die Ausrüstung ändert nur das Aussehen.

Mit **F** wechselst du auf unterstützten Geräten ins Vollbild. Mit **Esc**, **P** oder der Pausentaste hältst du an. Beim Fensterwechsel pausiert das Spiel automatisch. Nur zu Ende gefahrene Runden zählen für die Bestenliste. Sie zeigt die zehn längsten Abfahrten und die Zahl der perfekten Landungen.

## Eigene Figuren

Unter **Figuren → Eigenes Foto** kannst du ein Bild bis 25 MB wählen. JPG, PNG und WebP eignen sich besonders gut. AVIF, HEIC und HEIF funktionieren, wenn der Browser das Format decodieren kann. Verschiebe das Bild, drehe es und zoome mit dem Regler, dem Mausrad oder zwei Fingern. Gib deiner Figur einen Namen und wähle nach dem Speichern die Farbe des Outfits. Du kannst mehrere Figuren anlegen und vor jeder Runde wechseln.

Der Zuschnitt erfolgt im Browser. Nur der quadratische JPEG-Ausschnitt mit 384 × 384 Pixeln wird zusammen mit der Figur gespeichert. Das Spiel überträgt keine Bilder. Beim Löschen einer Figur bleiben ihre Ergebnisse unter „Gast“ erhalten.

Figuren, Ton, Ausrüstung, Münzen und Rekorde liegen in `localStorage` im jeweiligen Browserprofil. Die Spielstände verschiedener Adressen und Geräte sind getrennt. Bei gesperrtem oder vollem Speicher bleibt das Spiel für die laufende Sitzung nutzbar. Das Löschen der Websitedaten entfernt die gespeicherten Figuren und Rekorde.

## Builds und Tests

| Befehl | Ergebnis |
| --- | --- |
| `pnpm test` | Tests für Streckengenerierung, Physik, Zeitbonus, Profile und Bestenliste |
| `node scripts/balance.mjs` | Sieben Fahrweisen auf 100 Strecken vergleichen |
| `pnpm build` | TypeScript-Prüfung und statische Website in `dist/` |
| `pnpm preview` | Lokale Vorschau des Web-Builds |
| `pnpm offline` | Eigenständige Datei `dist/HillHeads.html` mit eingebetteten Schriften und Spielcode |
| `pnpm format` | Formatiert den Quellcode mit Prettier |

Die Offline-Datei kannst du direkt im Browser öffnen. Manche Browser beschränken den dauerhaften Speicher bei lokalen Dateien. Wenn du beide Varianten erzeugen möchtest, führe zuerst `pnpm build` und danach `pnpm offline` aus. Der Web-Build leert das Ausgabeverzeichnis.

## Aufbau

- Der [Geländegenerator](src/game/terrain.ts) mischt je nach Seed lange Abfahrten, kurze Hügelketten, tiefe Mulden, flache Passagen und Sprungrampen. Höhe, Neigung und Krümmung der Polynomkurven fünften Grades stimmen an den Übergängen überein. Ein Ringpuffer hält acht Streckenabschnitte vor. Die Kamera kann beliebig weit vorausschauen, ohne den Verlauf zu verändern.
- Die [Fahrphysik](src/game/physics.ts) nutzt dieselbe Kurve wie die Grafik. Der Höhenunterschied bestimmt die Änderung der Bewegungsenergie. Krümmung, Tempo und gespeicherter Schwung bestimmen den Absprung. Wie viel zusätzlicher Auftrieb nötig ist, hängt von der verbleibenden Höhe bis zur Kuppe ab.
- [Phaser-Szene](src/game/scene.ts) führt die Simulation in festen Schritten von 1/120 Sekunde aus. Ein eigenes Canvas-Spielobjekt zeichnet die Welt. Die Ansicht folgt der Figur und zoomt bei mehr Tempo heraus.
- [Grafik](src/art/) enthält die gezeichnete Figur, Schneepartikel, die Piste und zwischengespeicherte Parallax-Ebenen. Vier Farbpaletten gehen streckenabhängig ineinander über.
- [Oberfläche](src/ui/) enthält Menüs und Fotoeditor. [Profile](src/game/profiles.ts) verwaltet die lokalen Daten. [Sound](src/game/sound.ts) erzeugt die Geräusche über die Web Audio API.

HillHeads verwendet Phaser 3, TypeScript und Vite. Die Schriften Fraunces und Manrope sind über Fontsource lokal eingebunden. Für den Spielbetrieb sind kein Backend und keine externen Medienserver erforderlich.


Im Entwicklungsserver öffnet `/?seed=42` eine reproduzierbare Strecke. Das [Testprotokoll](docs/balance.md) beschreibt die Vergleichsfahrten und die Schalter für optionale Mechaniken.
