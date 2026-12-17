# Plan: Fehler beim Speichern einer Note nicht verschlucken (Issue #29)

Erstellt: 2026-12-17 · Status: done (Umsetzung abgeschlossen, PR offen)

## Ziel

Wenn das Speichern einer Note im Backend fehlschlägt, antwortet das Backend bisher trotzdem mit
Erfolg: `GradeService.create` fängt jede Exception in einem leeren `catch` und liefert die nicht
gespeicherte Entität mit `id 0` zurück. Der Fehler soll stattdessen weitergegeben werden, damit das
Frontend eine Fehlermeldung anzeigt. Danach kann die Behelfslösung im Frontend
(`if (!created.id)`) entfallen.

Betroffene Stellen (Stand `ca3a649`):

- `backend/src/main/java/ch/bbzw/m324/grade_compass/grade/GradeService.java` (Z. 35–38 leerer `catch`)
- `frontend/src/app/grades/grades.ts` (Z. 97–101 Behelfslösung)
- `backend/src/test/java/ch/bbzw/m324/grade_compass/grade/GradeServiceTest.java` (kein Test für den Fehlerfall)

## Annahmen und offene Fragen

- Annahme: Ein nicht abgefangener Fehler aus `repository.save` wird von Spring Boot mit HTTP 500
  beantwortet; das Frontend zeigt dann über `describe(err, 'Note konnte nicht gespeichert werden.')`
  bereits eine Meldung an. (bestätigt: nein → Entscheid E1)
- Annahme: Die restlichen Lint-Demo-Stellen (`System.out.println`, ungenutzte Felder, `public static`,
  `Comment`/`Id` in `Grade`) bleiben bei den Issues #30, #31 und #32. (bestätigt: ja, Abgrenzung)
- Annahme: `POST /api/grades` behält 201 im Erfolgsfall; nur der Fehlerfall ändert sich. (bestätigt: ja)

## Tasks

| ID  | Titel                                                                     | Agent    | Abhängig von | Status |
|-----|---------------------------------------------------------------------------|----------|--------------|--------|
| T1  | `GradeService.create`: leeren `catch` entfernen, Speicherfehler weitergeben | coder    | –            | done   |
| T2  | Backend-Test: Speicherfehler wird nicht verschluckt                         | tester   | T1           | done   |
| T3  | Frontend: Behelfslösung `!created.id` in `grades.ts` entfernen             | coder    | T1           | done   |
| T4  | Frontend-Tests und ESLint nach der Änderung ausführen                     | tester   | T3           | done (Verifikation durch tester) |
| T5  | Review des Diffs (T1–T4)                                                   | reviewer | T2, T4       | done (approve, 3 minor behoben in T2b) |
| T2b | Nachbesserung: redundanten Test entfernen, Status- und Körper-Assertion präzisieren | tester | T5           | done   |

Kein Doku-Task: README und `backend/docs/subject-dokumentation.md` beschreiben die Noten-API nicht
als fehlerverschluckend; es ändert sich kein Endpunkt und kein Verhalten, das dort dokumentiert ist.

## Akzeptanzkriterien

- [x] `POST /api/grades` antwortet bei einem Speicherfehler mit einem Fehlerstatus (5xx) statt mit 201 und `id 0`.
- [x] `GradeService.create` enthält keinen leeren `catch` mehr; die Exception aus `repository.save` erreicht den Aufrufer.
- [x] `frontend/src/app/grades/grades.ts` prüft nicht mehr auf `!created.id`.
- [x] Ein Backend-Test belegt, dass ein Speicherfehler nicht verschluckt wird (der Test ist ohne den Fix rot).
- [x] `make test` (Backend), `npm test` (Frontend) und `npm run lint` sind grün.

## Definition of Done

- [x] Backend-Tests grün (`make test` → 48 Tests, 0 Fehler)
- [x] Frontend-Tests grün (`npx ng test --watch=false` → 4 Dateien, 6 Tests)
- [x] ESLint grün (`npm run lint` → Exit 0, 0 Fehler, 11 vorbestehende Warnungen)
- [x] Review approved (VERDICT approve, keine blocker/major-Befunde)
- [x] Pull Request gegen `main` mit `Closes #29` erstellt (PR #57, https://github.com/arturict/m324-grade-compass/pull/57)
- [x] CI auf GitHub grün (`unittest` pass, 22 s)
- [x] Keine Änderung an Issues #30, #31, #32 im Diff

## Entscheide

| ID | Datum       | Entscheid                                                                                                             | Grund                                                                                                              | Zweitbeste Lösung                                                                        | Umkehr                                                  | Status |
|----|-------------|------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------|--------------------------------------------------------|--------|
| E1 | 2026-12-17  | Der Fehler aus `repository.save` wird unverändert weitergegeben (kein `catch`, kein Umwickeln in `ResponseStatusException`). | Kleinster Diff. Spring Boot beantwortet die nicht abgefangene Exception mit 500, das Frontend zeigt die Meldung bereits an. | `DataAccessException` abfangen und als `ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, ...)` mit Cause weiterwerfen. | In T1 eine `try`/`catch`-Kette ergänzen.               | gültig |
| E2 | 2026-12-17  | Die Prüfung `if (!created.id)` entfällt ohne Ersatzprüfung.                                                            | Das Backend antwortet im Fehlerfall jetzt mit einem Fehlerstatus (E1); die Prüfung war nur der Ausweg für das Verschlucken. | Prüfung als reine zusätzliche Absicherung behalten.                                     | Block in `grades.ts` wieder einfügen.                  | gültig |
| E3 | 2026-12-17  | Die drei minor-Befunde des Reviews werden behoben (T2b): redundanter Test gelöscht, Fehlerfall-Assertion auf 500 präzisiert, Erfolgsfall prüft zusätzlich den Antwortkörper. | Die Tests trugen die Verhaltensänderung, waren aber in der Aussage zu ungenau (ein Test prüfte nichts, einer prüfte zu breit). | Die minor-Befunde offen lassen und im PR kommentieren. | Tests zurück auf `5af7142` setzen. | gültig |
| E4 | 2026-12-17  | `TestRestTemplate` wird nicht verwendet, sondern `java.net.http.HttpClient`.                                       | Keine neue Abhängigkeit; der JDK-Client genügt für den HTTP-Beleg.                                                            | `TestRestTemplate` (neu adressiert in Boot 4.1.2).                                        | Integrationstest auf `TestRestTemplate` umstellen.    | gültig |

## Log

- 08:32 Issue #29 gelesen, Stand `ca3a649` analysiert, Plan erstellt, Branch `feature/29-grade-create-error` angelegt.
- 08:36 T1 coder → done: leerer `catch` in `GradeService.create` entfernt, Exception aus `repository.save` erreicht den Aufrufer · Commit `bfcff36`
- 08:40 T2 tester → done: Unit-Test (Exception erreicht den Aufrufer) und Integrationstest gegen echten Server (5xx statt 201) ergänzt, Gegenprobe mit alter Datei rot · Commit `5af7142`
- 08:41 T3 coder → done: Block `if (!created.id)` samt Kommentar in `grades.ts` entfernt · Commit `63a73bb`
- 08:43 T5 reviewer → done: VERDICT approve, 3 minor-Befunde (redundanter Test, Status-Assertion, Körperprüfung), 1 offener Befund ohne Pflichtbezug (Frontend-Test gehört zu #42)
- 08:44 T2b tester → done: die drei minor-Befunde behoben, `make test` → 48 Tests, 0 Fehler, Gegenprobe und Mutationsproben je rot · Commit `30e6315`
- 08:50 PR #57 erstellt (feature/29-grade-create-error → main, `Closes #29`), CI `unittest` auf GitHub grün (pass, 22 s)
- 08:45 T4 tester → done (Verifikation durch tester): `make test` 48/0, `ng test` 6/6, `npm run lint` 0 Fehler, Checkstyle/PMD/SpotBugs ohne neue Befunde, Fehlerfall im Frontend mit temporärem Test belegt („Note konnte nicht gespeichert werden.“) · ohne Commit (keine Dateiänderung)
