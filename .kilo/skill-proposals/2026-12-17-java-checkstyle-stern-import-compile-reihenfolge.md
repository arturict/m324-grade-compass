# Java: Stern-Import auflösen – der Compile-Lauf findet erst die fehlenden Importe

## Beobachtung

Im Task T4 (Issue #30, Projekt `m324-grade-compass`) sollten vier Stern-Importe durch
explizite Imports ersetzt werden:

- `jakarta.persistence.*` in `Grade.java` und `Subject.java`
- `org.springframework.web.bind.annotation.*` in `GradeController.java` und `SubjectController.java`

Der Checkstyle-Lauf meldete danach nur noch die Stern-Importe selbst und war grün:

```
[INFO] You have 0 Checkstyle violations.
```

Erst der nächste Lauf (`make pmd`, der im Makefile `compile` vorschaltet) brach mit einem
Compile-Fehler ab:

```
[ERROR] .../grade/GradeController.java:[24,6] Symbol nicht gefunden
  Symbol: Klasse ResponseStatus
[ERROR] .../subject/SubjectController.java:[27,6] Symbol nicht gefunden
  Symbol: Klasse ResponseStatus
```

Ursache: `ResponseStatus` liegt im selben Paket wie der Stern-Import
(`org.springframework.web.bind.annotation`), wurde aber beim Auflisten der offensichtlichen
Annotationen (`GetMapping`, `PostMapping`, `RequestBody`, `RequestMapping`, `RestController`)
übersehen. Checkstyle prüft nur die Import-Syntax, nicht die Auflösung der Bezeichner –
ein Stern-Import verbirgt genau diese Fehlerklasse.

## Vorschlag

Im Skill `clean-code` einen Abschnitt „Stern-Imports in Java auflösen" ergänzen:

1. Nach dem Ersetzen eines Stern-Imports immer den **Compile-Lauf** vor dem nächsten
   Lint-Lauf ausführen (`make compile` bzw. `mvn compile`), nicht nur Checkstyle.
2. Die Importliste aus dem **Quelltext** ableiten, nicht aus dem Bauchgefühl: jede im File
   verwendete Annotation und jede aus demselben Paket stammende Klasse prüfen
   (`@ResponseStatus` ist ein Annotationstyp wie `@GetMapping`).
3. Ein Stern-Import kann einen bereits vorhandenen Compile-Fehler verdeckt haben: bevor er
   entfernt wird, ist der Build grün (`mvn compile`), sonst ist der neue Compile-Fehler
   nicht eindeutig dem Umbau zuzuordnen.

## Begründung

Der Skill `clean-code` nennt bisher nur Go. In Java-Projekten ist die Reihenfolge
„Checkstyle zuerst" irreführend: `AvoidStarImport` ist eine reine Syntax-Regel und meldet
keine fehlenden Importe. Wer nur `make checkstyle` laufen lässt, hält die Änderung für grün
und übergibt einen nicht bauenden Branch. Der Compile-Lauf ist billig und findet die
Lücke sofort.

Belegt (Repo `m324-grade-compass`, Branch `feature/30-backend-cleanup`):

- `make checkstyle` nach dem Umbau → `You have 0 Checkstyle violations.`
- `make pmd` (mit vorgeschaltetem `compile`) → 3 Compile-Fehler `Symbol nicht gefunden:
  Klasse ResponseStatus`
- nach dem Nachimportieren von `ResponseStatus` → `make pmd`, `make spotbugs`, `make test`
  und `make linting` alle grün (Exit 0).
