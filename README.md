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

1. Wähle **Spielen** oder starte mit der Leertaste.
2. **Halte bergab gedrückt.** Nutze die Leertaste, die linke Maustaste oder einen Finger auf der Spielfläche.
3. **Lass in der Talsohle los.** Das Board nimmt den Schwung mit auf die nächste Kuppe. Mit ausreichend Geschwindigkeit hebst du ab.
4. **Drücke im Flug erneut**, um schneller zu sinken. Ziele auf die abfallende Seite des nächsten Hügels. Je besser dein Flugwinkel zum Hang passt, desto weniger Tempo verlierst du.

Eine perfekte Landung bringt einen Stern und Bonuszeit bis zum Maximum von 50 Sekunden. Mehrere perfekte Landungen in Folge bilden eine Serie. Im Verlauf der ersten 900 Meter werden die Hügel steiler und unregelmäßiger, das Höchsttempo steigt und das Zeitfenster für eine perfekte Landung wird enger.

Mit **Esc**, **P** oder der Pausentaste hältst du an. Beim Fensterwechsel pausiert das Spiel automatisch. Nur zu Ende gefahrene Runden zählen für die Bestenliste. Sie zeigt die zehn längsten Abfahrten und die Zahl der perfekten Landungen.

## Eigene Figuren

Unter **Figuren → Eigenes Foto** kannst du ein Bild bis 25 MB wählen. JPG, PNG und WebP eignen sich besonders gut. AVIF, HEIC und HEIF funktionieren, wenn der Browser das Format decodieren kann. Verschiebe das Bild, drehe es und zoome mit dem Regler, dem Mausrad oder zwei Fingern. Gib deiner Figur einen Namen und wähle nach dem Speichern die Farbe des Outfits. Du kannst mehrere Figuren anlegen und vor jeder Runde wechseln.

Der Zuschnitt erfolgt im Browser. Nur der quadratische JPEG-Ausschnitt mit 384 × 384 Pixeln wird zusammen mit der Figur gespeichert. Das Spiel überträgt keine Bilder. Beim Löschen einer Figur bleiben ihre Ergebnisse unter „Gast“ erhalten.

Figuren, Ton und Rekorde liegen in `localStorage` im jeweiligen Browserprofil. Die Spielstände verschiedener Adressen und Geräte sind getrennt. Bei gesperrtem oder vollem Speicher bleibt das Spiel für die laufende Sitzung nutzbar. Das Löschen der Websitedaten entfernt die gespeicherten Figuren und Rekorde.

## Builds und Tests

| Befehl | Ergebnis |
| --- | --- |
| `pnpm test` | Tests für Streckengenerierung, Physik, Zeitbonus, Profile und Bestenliste |
| `pnpm build` | TypeScript-Prüfung und statische Website in `dist/` |
| `pnpm preview` | Lokale Vorschau des Web-Builds |
| `pnpm offline` | Eigenständige Datei `dist/HillHeads.html` mit eingebetteten Schriften und Spielcode |
| `pnpm format` | Formatiert den Quellcode mit Prettier |

Die Offline-Datei kannst du direkt im Browser öffnen. Manche Browser beschränken den dauerhaften Speicher bei lokalen Dateien. Wenn du beide Varianten erzeugen möchtest, führe zuerst `pnpm build` und danach `pnpm offline` aus. Der Web-Build leert das Ausgabeverzeichnis.

## Aufbau

- [Physik und Gelände](src/game/physics.ts) laufen unabhängig von Phaser. Ein Startwert bestimmt die Höhen und Abstände der Kuppen. Ein Ringpuffer hält nur die zuletzt benötigten Stützpunkte. Die Simulation nutzt Hangneigung und Krümmung für die Fahrt am Boden, Schwerkraft für die Flugbahn und die Geschwindigkeitskomponente entlang des Hangs für die Landung.
- [Phaser-Szene](src/game/scene.ts) führt die Simulation in festen Schritten von 1/120 Sekunde aus. Ein eigenes Canvas-Spielobjekt zeichnet die Welt. Die Ansicht folgt der Figur und zoomt bei mehr Tempo heraus.
- [Grafik](src/art/) enthält die gezeichnete Figur, Schneepartikel, die Piste und zwischengespeicherte Parallax-Ebenen. Der Himmel wechselt streckenabhängig zwischen Tag, Abend und Nacht.
- [Oberfläche](src/ui/) enthält Menüs und Fotoeditor. [Profile](src/game/profiles.ts) verwaltet die lokalen Daten. [Sound](src/game/sound.ts) erzeugt die Geräusche über die Web Audio API.

HillHeads verwendet Phaser 3, TypeScript und Vite. Die Schriften Lilita One und Nunito sind über Fontsource lokal eingebunden. Für den Spielbetrieb sind kein Backend und keine externen Medienserver erforderlich.
