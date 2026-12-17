# Plan: Fehler beim Speichern einer Note nicht verschlucken (Issue #29)

Erstellt: 2026-12-17 · Status: draft (bereit zur Umsetzung)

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
| T1  | `GradeService.create`: leeren `catch` entfernen, Speicherfehler weitergeben | coder    | –            | todo   |
| T2  | Backend-Test: Speicherfehler wird nicht verschluckt                         | tester   | T1           | todo   |
| T3  | Frontend: Behelfslösung `!created.id` in `grades.ts` entfernen             | coder    | T1           | todo   |
| T4  | Frontend-Tests und ESLint nach der Änderung ausführen                     | tester   | T3           | todo   |
| T5  | Review des Diffs (T1–T4)                                                   | reviewer | T2, T4       | todo   |

Kein Doku-Task: README und `backend/docs/subject-dokumentation.md` beschreiben die Noten-API nicht
als fehlerverschluckend; es ändert sich kein Endpunkt und kein Verhalten, das dort dokumentiert ist.

## Akzeptanzkriterien

- [ ] `POST /api/grades` antwortet bei einem Speicherfehler mit einem Fehlerstatus (5xx) statt mit 201 und `id 0`.
- [ ] `GradeService.create` enthält keinen leeren `catch` mehr; die Exception aus `repository.save` erreicht den Aufrufer.
- [ ] `frontend/src/app/grades/grades.ts` prüft nicht mehr auf `!created.id`.
- [ ] Ein Backend-Test belegt, dass ein Speicherfehler nicht verschluckt wird (der Test ist ohne den Fix rot).
- [ ] `make test` (Backend), `npm test` (Frontend) und `npm run lint` sind grün.

## Definition of Done

- [ ] Backend-Tests grün (`make test`)
- [ ] Frontend-Tests grün (`npm test`)
- [ ] ESLint grün (`npm run lint`)
- [ ] Review approved
- [ ] Pull Request gegen `main` mit `Closes #29` erstellt
- [ ] Keine Änderung an Issues #30, #31, #32 im Diff

## Entscheide

| ID | Datum       | Entscheid                                                                                                             | Grund                                                                                                              | Zweitbeste Lösung                                                                        | Umkehr                                                  | Status |
|----|-------------|------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------|--------------------------------------------------------|--------|
| E1 | 2026-12-17  | Der Fehler aus `repository.save` wird unverändert weitergegeben (kein `catch`, kein Umwickeln in `ResponseStatusException`). | Kleinster Diff. Spring Boot beantwortet die nicht abgefangene Exception mit 500, das Frontend zeigt die Meldung bereits an. | `DataAccessException` abfangen und als `ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, ...)` mit Cause weiterwerfen. | In T1 eine `try`/`catch`-Kette ergänzen.               | gültig |
| E2 | 2026-12-17  | Die Prüfung `if (!created.id)` entfällt ohne Ersatzprüfung.                                                            | Das Backend antwortet im Fehlerfall jetzt mit einem Fehlerstatus (E1); die Prüfung war nur der Ausweg für das Verschlucken. | Prüfung als reine zusätzliche Absicherung behalten.                                     | Block in `grades.ts` wieder einfügen.                  | gültig |

## Log

- 08:32 Issue #29 gelesen, Stand `ca3a649` analysiert, Plan erstellt, Branch `feature/29-grade-create-error` angelegt.
