# Code of Conduct

Regeln für unsere Zusammenarbeit an der Projektarbeit M324 (Notenkompass mit CI/CD Pipeline).

## Zusammenarbeit

- Wir gehen respektvoll miteinander um und geben sachliches Feedback.
- Probleme und Blocker melden wir früh im Team, nicht erst kurz vor der Abgabe.
- Alle können jeden Teil erklären: Pipeline, Tests, Linting, Docker, Deployment. Im Fachgespräch muss jedes Teammitglied jede Frage beantworten können. Wer etwas umsetzt, erklärt es den anderen.

## Aufgaben

- Jede Aufgabe ist ein Issue im GitHub Project (Board mit `Todo`, `In Progress`, `Done`).
- Wer an einem Issue arbeitet, weist es sich zu und verschiebt es nach `In Progress`.
- Fertig ist eine Aufgabe erst, wenn der Workflow auf `main` grün ist und die Änderung online läuft.

## Branches

- Auf `main` wird nicht direkt gearbeitet. Jede Änderung kommt über einen Pull Request.
- Pro Issue ein Branch, benannt nach Zweck: `feature/grade-delete`, `fix/cors-origin`, `hotfix/db-crash`, `doc/readme`.
- Vor dem Pull Request den eigenen Branch mit dem aktuellen `main` aktualisieren (`git pull origin main`).

## Commits

- Kleine Commits, eine Änderung pro Commit.
- Commit Messages auf Englisch, im Imperativ und kurz: `Add endpoint to delete grades`, `Fix CORS for GitHub Pages`.
- Keine generierten Dateien (`target/`, `node_modules/`, `dist/`) und keine Secrets.

## Pull Requests

- Der PR beschreibt kurz, was sich ändert und warum, und enthält `Closes #<Nummer>`.
- Gemergt wird nur, wenn alle Jobs grün sind (Tests, SonarQube, ESLint).
- Ein anderes Teammitglied prüft den PR und genehmigt ihn (Approve). GitHub verlangt das für `main`.
- Merge-Konflikte löst, wer den PR erstellt hat.

## Code

- Geändertes Verhalten bekommt einen passenden Test.
- SonarQube und ESLint melden keine neuen Befunde.
- Wir halten uns an die bestehende Struktur: Controller → Service → Repository, Frontend nach Seiten.
- Einfach vor clever: keine Abstraktionen, die das Projekt nicht braucht.

## Secrets

- Passwörter, Tokens und Keys stehen nie im Repository oder im Workflow, sondern in GitHub Secrets oder in einer `.env` auf dem Server.
- Die Standardwerte in `application.properties` und `backend/compose.yaml` gelten nur für die lokale Entwicklung.
- Ein versehentlich gepushtes Secret wird sofort ersetzt, nicht nur gelöscht.

## Releases und Deployment

- Veröffentlicht wird nur von `main` und nur, wenn alle vorherigen Jobs erfolgreich waren.
- Images sind mit dem Commit getaggt, damit jede Version zurückverfolgt und zurückgerollt werden kann.
- Releases folgen Semantic Versioning: `v1.0.0`, `v1.1.0`, `v1.1.1`.
