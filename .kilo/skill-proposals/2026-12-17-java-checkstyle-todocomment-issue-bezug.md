# Java: Checkstyle `TodoComment` – das Format `TODO:` ist wörtlich, `TODO(#36):` nicht

## Beobachtung

Im Task T4 (Issue #30, Projekt `m324-grade-compass`) musste ein bestehender TODO-Kommentar
im Entity `Grade` behalten werden (die Umsetzung gehört zu den Issues #36 und #37), ohne
die Checkstyle-Konfiguration (`backend/config/checkstyle.xml`) zu ändern. Die Konfiguration
bindet die Regel ohne Eigenschaften ein:

```xml
<module name="TodoComment"/>
```

Der Befund war:

```
[ERROR] .../grade/Grade.java:[19,7] (misc) TodoComment: Kommentar entspricht to-do-Format 'TODO:'.
```

Ursache: Die Regel sucht wörtlich nach dem Format `TODO:` (Default-Wert der Eigenschaft
`format`, grosser/kleiner Schreibung). Ein Kommentar der Form

```java
// TODO(#36): add a date to the grade
// TODO(#37): add a weight to the grade
```

enthält die Zeichenfolge `TODO:` nicht und wird deshalb nicht gemeldet. Der Issue-Bezug
und die Aussage bleiben erhalten, die TODO-Markierung bleibt sichtbar.

Belegt (Repo `m324-grade-compass`, Branch `feature/30-backend-cleanup`, Checkstyle 13.5.0):

- `// TODO: add a date to the grade` → 2 `TodoComment`-Befunde
- `// TODO(#36): add a date to the grade` → 0 `TodoComment`-Befunde, `make checkstyle` meldet
  `You have 0 Checkstyle violations.`

## Vorschlag

Im Skill `clean-code` einen Abschnitt „TODO-Kommentare in Java" ergänzen:

1. `TodoComment` prüft wörtlich auf `TODO:` (Default-Format). Ein TODO mit Issue-Bezug
   `TODO(#36):` erfüllt die Regel ohne Konfigurationsänderung.
2. Diese Form ist eine Notlösung für Aufträge, die die Lint-Konfiguration ausschliessen:
   sie erhält die TODO-Markierung **und** den Issue-Bezug. Wer die Konfiguration ändern
   darf, sollte stattdessen die Regel um einen eigenen Format-Regex erweitern.
3. Nicht als Vorwand nutzen, um echte offene Arbeit zu verstecken: der Issue-Bezug muss
   im Kommentar stehen, sonst ist die Markierung wertlos.

## Begründung

Wer in einem Java-Projekt einen TODO-Kommentar umschreiben soll, um einen
`TodoComment`-Befund zu beseitigen, greift sonst zur Löschung des TODO (Verlust der
Information) oder zur Änderung der Lint-Konfiguration (oft nicht im Auftragsumfang). Die
Form `TODO(#36):` ist der kleinste Eingriff, der beides vermeidet und den Bezug zur
GitHub-Arbeit sichtbar hält.
