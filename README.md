# HillHeads

Ein 2D-Snowboardspiel für Desktop und Smartphone. Die Piste entsteht bei jeder Abfahrt neu und hat keine Ziellinie. Du startest mit 50 Sekunden. Mit guten Landungen und Backflips gewinnst du Zeit und Tempo.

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

## Spielmodus wechseln

Oben im Startmenü wechselst du zwischen **Freestyle** und **Ein Finger**. Freestyle ist auf der Startseite vorausgewählt. Figuren, Guthaben, Outfits und Boards kannst du in beiden Modi nutzen. Jeder Modus hat seine eigene Bestenliste. Frühere Rekorde bleiben unter **Ein Finger** gespeichert.

**Ein Finger** ist auch direkt unter `/klassik/` erreichbar. Halte die Piste, die Maustaste oder die Leertaste bergab gedrückt und lass bei den goldenen Pfeilen in der Mulde los. Drücke im Flug, um schneller zu sinken. Auf hohen Sprüngen dreht sich die Figur automatisch. Am meisten Zeit holst du heraus, wenn du im passenden Winkel auf dem nächsten Abhang landest. Die [Fahrtests](docs/balance.md) beschreiben die Ein-Finger-Physik.

## Erste Abfahrt in Freestyle

1. Wähle **Abfahrt**. Das Board fährt sofort los. Tippe auf die Piste, klicke mit der linken Maustaste oder drücke die Leertaste, um zu springen.
2. **Halte für einen Salto gedrückt.** Die Figur zieht die Beine an und greift ans Board. Lass los, sobald der Bogen um die Figur gold aufleuchtet. Ein heller Ton markiert das gleiche Zeitfenster.
3. **Entscheide in der Luft.** Weiterhalten führt direkt in die nächste Drehung. Zu früh losgelassen? Drücke erneut, solange die Höhe für eine Korrektur reicht. Bei einer verdrehten Landung stürzt du.
4. **Kombiniere Tricks.** Drücke im Flug die Pfeiltasten oder tippe auf die Pfeile unten rechts. Versuche beim ersten Sprung erst ←, dann →. Nach einer sicheren Landung bringen dir beide Grabs zusammen 260 Punkte, zwei Bonusmünzen und einen Temposchub.
5. **Nutze die Mulden.** Halte bergab ↓, den Doppelpfeil oder die rechte Maustaste und lass am Fuß des Hangs los. So duckst du dich auch unter Toren. Nutze im Flug den Doppelpfeil oder die rechte Maustaste, um schneller zu sinken.
6. **Wähle deine Linie.** Überspringe Felsen und Holzstapel. Eis beschleunigt dich, Schanzen lassen dich abheben und Glocken bringen fünf Münzen. Lande auf einem Wimpelseil und spring wieder ab oder fliege mit einem Trick durch den leuchtenden Ring darüber. Die Schneelandung sichert die Trickpunkte und die Münzprämie für Saltos.

| Pfeil | Im Flug | Auf der Piste |
| --- | --- | --- |
| ← | Tail Grab | Absprung mit Tail Grab |
| ↑ | Method | Absprung mit Method |
| ↓ | Rocket | Ducken und Schwung holen |
| → | Nose Grab | Absprung mit Nose Grab |

Jede Richtung zählt pro Kombo einmal. Grabs lassen sich während eines Saltos ausführen. Die Leertaste steuert weiterhin die Drehung. Die bebilderte Übersicht findest du im Menü unter **?**.

![Backflip mit Method und Zeitgewinn](docs/landing.png)

**Strecke und Zeitdruck** · Alle 200 Meter beginnt ein anderes Gebiet. Auf Alpenglühen folgen Eisfjord, Polarlicht und Goldgrat. Unter zwölf Sekunden Restzeit kommt die Lawine näher. Ein Zeitbonus verschafft dir wieder Abstand.

Der [Mechanikvergleich](docs/mechanics.md) erklärt die Steuerung und die Unterschiede zur Referenz.

Lande passend zum Hang, überspringe mindestens zwei Kuppen oder lande einen Salto für einen Stern. Serien bringen mehr Zeit und Tempo. Mit guten Kombinationen kannst du bis zu 216 km/h erreichen. Die Uhr fasst höchstens 50 Sekunden. Mit der Strecke sinkt der Zeitbonus. Eine verdrehte Landung beendet die Abfahrt sofort. Deine Münzen und die gefahrene Strecke zählen trotzdem.

**Shop** · Sammle Münzen entlang der Piste und in der Luft. Jeder gelandete Salto bringt drei weitere Münzen. Unter „Upgrades“ verbesserst du Drehung, Balance, Sprungkraft, Wachs und Magnet in jeweils drei Stufen. Unter „Styles“ kannst du Outfits und Boards anprobieren, kaufen und wieder ablegen. Guthaben und Ausrüstung gelten für alle Figuren im selben Browserprofil.

Mit **F** schaltest du auf unterstützten Geräten den Vollbildmodus um. Mit **Esc**, **P** oder der Pausentaste hältst du an. Beim Fensterwechsel pausiert das Spiel automatisch. Nur zu Ende gefahrene Runden zählen für die Bestenliste. Sie zeigt die zehn längsten Abfahrten und die Zahl der perfekten Landungen.

## Eigene Figuren

Unter **Figuren → Eigenes Foto** kannst du ein Bild bis 25 MB wählen. JPG, PNG und WebP eignen sich besonders gut. AVIF, HEIC und HEIF funktionieren, wenn der Browser das Format decodieren kann. Verschiebe das Bild, drehe es und zoome mit dem Regler, dem Mausrad oder zwei Fingern. Gib deiner Figur einen Namen und wähle nach dem Speichern die Farbe des Outfits. Du kannst mehrere Figuren anlegen und vor jeder Runde wechseln.

Der Zuschnitt erfolgt im Browser. Nur der quadratische JPEG-Ausschnitt mit 384 × 384 Pixeln wird zusammen mit der Figur gespeichert. Das Spiel überträgt keine Bilder. Beim Löschen einer Figur bleiben ihre Ergebnisse unter „Gast“ erhalten.

Münzen, Käufe, Figuren, Ton und Rekorde liegen in `localStorage` im jeweiligen Browserprofil. Die Spielstände verschiedener Adressen und Geräte sind getrennt. Bei gesperrtem oder vollem Speicher bleibt das Spiel für die laufende Sitzung nutzbar. Das Löschen der Websitedaten entfernt die gespeicherten Figuren und Rekorde.

## Builds und Tests

| Befehl | Ergebnis |
| --- | --- |
| `pnpm test` | Tests für Streckengenerierung, Physik, Zeitbonus, Profile und Bestenliste |
| `pnpm build` | TypeScript-Prüfung und statische Website in `dist/` |
| `pnpm preview` | Lokale Vorschau des Web-Builds |
| `pnpm offline` | Eigenständige Datei `dist/HillHeads.html` mit eingebetteten Schriften und Spielcode |
| `pnpm format` | Formatiert den Quellcode mit Prettier |

Die Offline-Datei enthält Freestyle und lässt sich direkt im Browser öffnen. Manche Browser beschränken den dauerhaften Speicher bei lokalen Dateien. Wenn du beide Varianten erzeugen möchtest, führe zuerst `pnpm build` und danach `pnpm offline` aus. Der Web-Build leert das Ausgabeverzeichnis.

## Aufbau

- Der [Geländegenerator](src/game/terrain.ts) mischt je nach Seed lange Abfahrten, kurze Hügelketten, tiefe Mulden, flache Passagen und Sprungrampen. Höhe, Neigung und Krümmung der Polynomkurven fünften Grades stimmen an den Übergängen überein. Ein Ringpuffer hält acht Streckenabschnitte vor. Die Kamera kann beliebig weit vorausschauen, ohne den Verlauf zu verändern.
- Die [Fahrphysik](src/game/physics.ts) nutzt dieselbe Kurve wie die Grafik. Der Höhenunterschied bestimmt die Änderung der Bewegungsenergie. Krümmung, Tempo und gespeicherter Schwung bestimmen den Absprung. Der Luftwiderstand wächst quadratisch mit dem Tempo.
- [Phaser-Szene](src/game/scene.ts) führt die Simulation in festen Schritten von 1/120 Sekunde aus. Ein eigenes Canvas-Spielobjekt zeichnet die Welt. Die Ansicht folgt der Figur und zoomt bei mehr Tempo heraus.
- [Grafik](src/art/) enthält die gezeichnete Figur, Schneepartikel, die Piste und zwischengespeicherte Parallax-Ebenen. Die Landschaft wechselt mit der zurückgelegten Strecke.
- [Oberfläche](src/ui/) enthält Menüs und Fotoeditor. [Profile](src/game/profiles.ts) verwaltet die lokalen Daten. [Sound](src/game/sound.ts) erzeugt die Geräusche über die Web Audio API.

HillHeads verwendet Phaser 3, TypeScript und Vite. Manrope und Fraunces sind über Fontsource lokal eingebunden. Für den Spielbetrieb sind kein Backend und keine externen Medienserver erforderlich.

## Entwicklung und Veröffentlichung

- `dev` sammelt die Änderungen aus kleinen, einem Issue zugeordneten Commits. Vercel erstellt dafür eine Vorschau.
- Für eine Veröffentlichung öffnest du einen Pull Request von `dev` nach `main`. Prüfe die Tests und die Vorschau. GitHub verlangt die Freigabe des Codeowners.
- `main` ist für die Produktion vorgesehen. Über die bestehende [Git-Anbindung von Vercel](https://vercel.com/docs/git) löst jeder Push auf diesen Branch, auch ein Merge, einen neuen Build aus. Nach erfolgreichem Build wird die Version auf [HillHeads](https://hill-heads-runner.vercel.app/) veröffentlicht.

[vercel.json](vercel.json) aktiviert Deployments für beide Branches, startet den Vite-Build und legt `dist` als Ausgabe fest. Die Zuordnung von `main` zur Produktionsumgebung erfolgt im Vercel-Projekt. Die Offline-Datei wird separat lokal gebaut.
