# Java/Spring: SLF4J-Logger statt `System.out.println` – PMD `GuardLogStatement` beachten

## Beobachtung

Im Task T1 (Issue #30, `GradeService.create`, Projekt `m324-grade-compass`) wurde
`System.out.println("Creating grade for subject " + request.subjectId())` durch einen
SLF4J-Logger ersetzt. Die naiv nach Plan umgesetzte Variante

```java
LOGGER.info("Creating grade for subject {}", request.subjectId());
```

erzeugt sofort einen neuen PMD-Befund, obwohl die Lint-Zahl des Plans (7 → 3) sonst erreicht
worden wäre:

```
PMD Failure: ch.bbzw.m324.grade_compass.grade.GradeService:26 Rule:GuardLogStatement
Priority:2 Logger calls should be surrounded by log level guards..
```

Ursache: Die Regel `GuardLogStatement` stammt aus `category/java/bestpractices.xml`, die im
Ruleset `backend/config/pmd-ruleset.xml` pauschal eingebunden ist (`<rule
ref="category/java/bestpractices.xml"/>`). Nach der Regelimplementierung braucht ein
Logger-Aufruf **keinen** Guard, wenn alle Argumente „low overhead" sind – direkt erreichbare
Variablen/Felder, Konstanten oder formatierte Logging-Argumente. Ein **Methodenaufruf** wie
`request.subjectId()` ist keines davon: die Regel meldet ihn als „expensive / possible
side-effects" und verlangt den Guard.

Der Fix ist der vom Regeltext selbst empfohlene Guard, der die geforderte Log-Zeile
wörtlich erhält:

```java
if (LOGGER.isInfoEnabled()) {
    LOGGER.info("Creating grade for subject {}", request.subjectId());
}
```

Alternativ ohne Guard: das Argument zuerst in eine lokale Variable ziehen
(`Long subjectId = request.subjectId();` → direkter Zugriff → kein Guard nötig). Der Guard
ist aber der idiomatische Weg und entspricht der Regel-Dokumentation.

Belegt (Repo `m324-grade-compass`, Branch `feature/30-backend-cleanup`, PMD 7.17.0):

- `make pmd` mit ungeguertem Logger-Aufruf → `PMD 7.17.0 has found 4 violations`
  (die 3 alten Befunde `Grade.Id`, `Grade.Comment`, `Subject.Id` plus der neue
  `GuardLogStatement`).
- `make pmd` mit `if (LOGGER.isInfoEnabled())` → `PMD 7.17.0 has found 3 violations`
  (nur noch die drei alten, ausserhalb des Auftrags liegenden Befunde).
- Checkstyle bleibt in beiden Fällen bei 11 Befunden (der Guard hat Klammern, also kein
  `NeedBraces`-Befund), `make test` bleibt grün (48 Tests, 0 Fehler).

SLF4J 2.0.20 und Logback 1.5.38 liegen in diesem Projekt über `spring-boot-starter-logging`
auf dem Compile-Classpath – für den Logger ist keine neue Abhängigkeit nötig
(belegt mit `mvn -f backend/pom.xml dependency:tree`).

## Vorschlag

Im Skill `clean-code` einen Abschnitt „Logging in Java (Spring Boot)" ergänzen, analog zum
vorhandenen Abschnitt „Web-Layer in Go":

1. `System.out.println`/`System.err.println` im Backend durch einen SLF4J-Logger ersetzen:
   `private static final Logger LOGGER = LoggerFactory.getLogger(Klasse.class);`
   (Feldname `LOGGER` in Grossbuchstaben, weil `static final` – Checkstyle `ConstantName`
   und PMD `FieldNamingConventions` verlangen das; `log` als `static final` wäre ein
   Befund).
2. Parameter statt String-Konkatenation verwenden (`LOGGER.info("Creating grade for
   subject {}", request.subjectId());`), aber **Methodenaufrufe als Argument mit einem
   `isInfoEnabled()`-Guard umschliessen** – sonst meldet PMD `GuardLogStatement` einen
   neuen Befund, sobald `category/java/bestpractices.xml` pauschal eingebunden ist.
3. Der Guard ändert das Verhalten nicht: `isInfoEnabled()` ist bei Default-Konfiguration
   (`INFO`) true, die Meldung erscheint also genau wie vorher – nur nicht mehr auf `stdout`,
   sondern über den konfigurierten Logback-Appender.

## Begründung

Der Skill `clean-code` regelt bisher nur Logging für Go. In Java-Projekten mit
PMD-`bestpractices`-Kategorie führt die Umstellung von `println` auf einen Logger sonst
regelmässig zu einem *neuen* Lint-Befund, obwohl die eigentliche Aufgabe (kein
`System.out.println`) erfüllt ist. Wer das nicht kennt, sucht dann in der
Lint-Konfiguration statt im Aufrufer – und die Konfiguration ist meist nicht Teil des
Auftrags. Der Guard ist eine Zeile und hält die erwartete Befundzahl stabil.
