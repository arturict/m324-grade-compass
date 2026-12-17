# Übergabe

Stand: m324-grade-compass – Issue #29 („Fehler nicht verschlucken (Backend)") ist umgesetzt: Das Backend gibt Speicherfehler beim Anlegen einer Note weiter, das Frontend zeigt die Fehlermeldung.
Branch: feature/29-grade-create-error   Commit: be4fb9d (docs: Plan fuer Issue #29 auf abgeschlossen setzen)
Plan: .kilo/plans/2026-12-17-29-fehler-nicht-verschlucken.md
Phase: 1 von 1

## Erledigt
- T1 Backend-Fix – leerer `catch` in `GradeService.create` entfernt, Exception aus `repository.save` erreicht den Aufrufer, Commit `bfcff36`
- T2 Backend-Tests – Unit-Test (Exception erreicht den Aufrufer) und Integrationstest gegen echten Server (500 statt 201 mit `id 0`), Commit `5af7142`
- T3 Frontend – Block `if (!created.id)` samt Kommentar in `grades.ts` entfernt, Commit `63a73bb`
- T2b Nachbesserung – redundanter Test gelöscht, Fehlerfall-Assertion auf 500, Erfolgsfall prüft den Antwortkörper, Commit `30e6315`
- T4 Verifikation – `make test` 48/0, `ng test` 6/6, `npm run lint` 0 Fehler, Checkstyle/PMD/SpotBugs ohne neue Befunde (durch tester, ohne Commit)
- T5 Review – VERDICT approve, keine blocker- oder major-Befunde
- Skill-Vorschläge – zwei Dateien unter `.kilo/skill-proposals/` (Commits `3cd0cfd`, `cff88b1`), noch vom skiller zu verarbeiten

## Offen
- Pull Request gegen `main` – wird nach dem Plan-Abschluss erstellt (`Closes #29`), der Mensch nimmt ihn an
- Issue #42 – dauerhafter Test für die Grades-Seite im Frontend (Fehlerfall → sichtbare Meldung); der Beleg aus T4 war absichtlich temporär
- Issues #30, #31, #32 – Checkstyle (15), PMD (7), SpotBugs (4) und ESLint (11 Warnungen) sind weiterhin rot; genau diese Befunde sind hier bewusst nicht angefasst worden
- `npm audit` – 17 Schwachstellen (14 moderate, 3 critical) in der bestehenden Abhängigkeitsstruktur, gehört in eine eigene Aufgabe

## Nächster Schritt
Pull Request `feature/29-grade-create-error` → `main` mit `Closes #29` erstellen und dem Menschen zur Annahme vorlegen.

## Entscheidungen
- E1 – Die Exception aus `repository.save` wird unverändert weitergegeben, nicht in `ResponseStatusException` umwickelt (kleinster Diff, Spring Boot antwortet mit 500)
- E2 – Die Frontend-Prüfung `if (!created.id)` entfällt ohne Ersatz, weil das Backend im Fehlerfall jetzt mit einem Fehlerstatus antwortet
- E3 – Die drei minor-Befunde des Reviews wurden behoben (T2b)
- E4 – Der HTTP-Beleg läuft über `java.net.http.HttpClient`, nicht über `TestRestTemplate` (keine neue Abhängigkeit)
