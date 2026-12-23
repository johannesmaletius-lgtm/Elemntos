# Elementos – James Visual-Pilot 01

Eigenständiger Vorschlagsbranch von main 45871871d48e55cd1fe298919bc0f2d698960d3a. Kein Live-Deploy, kein Merge. Engine, Spielfigurphysik, Kollisionskarte, Levelkoordinaten, Multiplayer- und Gegnerlogik bleiben unverändert. Ziel: die existierende Welt lebendiger wirken lassen statt den Hauptweg umzubauen.

## Art Direction

- **Der Aufbruch (Level 1):** atmosphärische Ruineninseln mit Wasserfall und weichen Wolken im Fernhintergrund. Farbpalette und Pixel-Art orientieren sich an der tatsächlichen Bildvorlage `assets/src/world1_background.jpg`.
- **Das Himmelstor (Level 10):** eisige Ruinen, entferntes Himmelsportal mit Festung und glazialem Wasserfall, dunkler Sternenhimmel und grüne Polarlichter.
- Originale, über ImageGen erzeugte 2D-Panoramen als WebP, 1280×720. <76 KB für beide zusammen (47,720 B + 27,434 B). Hintergrund allein enthält weder Spieler noch Spielobjekte: Boden, Münzen, Kristalle, Feinde und sichtbare Kollisionsflächen sind weiter die echte Engine. Neue Hintergründe laufen als Fernschicht mit Faktor 0,045, spiegelnde Randkanten vermeiden beim Wiederholen harte Sprünge. Vorhandene separate mittlere Inseln (0,12), Wolken (0,22/0,4), Wolkenmeer (0,55) und Vordergrund bleiben in Bewegung; Transparenz der mittleren Dekoration ist in diesen beiden Biomen gedämpft, damit die Spielfigur und echte Plattform lesbar bleiben. Andere acht Level behalten ihre bestehende Gestaltung. Bei nicht geladener/fehlerhafter Grafik wird sofort der bisherige prozedurale Hintergrund verwendet.
- Eigenständige kleine Vektoricons (Luftspirale, Tropfen/Dash, Stein, Flamme, Truppe) in einer konsistenten, klar umrandeten Formfamilie. Element bleibt auch ohne Farben durch Form unterscheidbar. Icon sitzt in tatsächlicher Figurenauswahl, HUD, Touch-Taste, Pause-Hilfe, Karten-Figurwahl und Truppenliste. Touch-Fähigkeitsbutton erhält eine passende zugängliche Beschriftung. Keine Änderung an Elementfähigkeiten.

## Tatsächliche Screenshots (aus dem lokalen Branch)

![Level 1 im Gameplay](level-01-gameplay.webp)
![Level 10 im Gameplay](level-10-gameplay.webp)
![Level 10 kompakt mit eingeblendeten Touch-Steuerelementen](level-10-compact.webp)

## Manuell / weiter testen

Statisch lokal: `python -m http.server 8766 --directory public` aus Repo-Wurzel und `http://localhost:8766/`. Bestehender Node-Server geht ebenfalls. Normale Karte/Progression bleiben unverändert; Test für Level 10 nutzte einen isolierten Browser-Kontext mit den ersten 9 Leveln als geschafft markiert, nicht geänderte Produktivdaten.

### Tatsächlich getestet

- Lokaler Chromium: Titel → Allein → Figur Luft → Karte → Level 1 → Bewegung/Sprung (2 Münzen), Pause/Weiter → Karte. Bild geladen, 1280px, keine HTTP-/Pageerrors.
- Gleiches in Level 10, bei 1366×768 und 844×390 mit Desktop-/Touch-Kontext. Beide Darstellungen visuell geprüft, Goldmünzen, reale Kanten und HUD lesbar; in beiden lief Bewegung/Sprung per Tastatur, Pause und Rückkehr. Touch-Controls sichtbar; Simulator prüfte nicht alle manuellen Gesten. Kein echter Gerätetest, kein kompletter Level-Durchlauf, weder echter P2P-Test noch Live-Deploy. Kein belastbarer Framezeit-Vergleich; erst bei Erweiterung zu weiteren Biomen mit gleichen Geräten messen.
- Node-Syntaxcheck der drei betroffenen JS-Module.

## Für Claude

Kollisionskacheln und Gameplay unangetastet lassen. Falls später Welt-1-Finale oder Gruppenmechanik umgesetzt werden, die Pilot-Assets weiter als **nicht interaktive** Kulisse behandeln. Hintergrundmodul ist getrennt, Rest-UI hat keine Engine-Abhängigkeit. Erst nach Sichtprüfung mit echtem Gameplay die anderen acht Biome erweitern; keine neue Spielewelt als Teil dieses PR.
