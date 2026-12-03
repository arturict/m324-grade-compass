# AGENTS.md

Notenkompass für das Modul M324 (DevOps). Ziel ist die Bestnote in der Projektarbeit: eine vollständige CI/CD Pipeline und eine Weiterentwicklung, die das ganze Team im Fachgespräch erklären kann.

- Auftrag: https://infmod.gitlab.io/m324/projekt/ und https://infmod.gitlab.io/m324/projekt/entwicklung/
- Teamregeln: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)

## Wie Agents hier helfen

Das Team setzt die Pipeline und die Weiterentwicklung selbst um und muss jede Zeile im Fachgespräch erklären können. Deshalb:

- Erklären, Fragen beantworten, Fehler im Log deuten und Code reviewen statt ganze Issues zu lösen.
- Code nur auf Nachfrage und in kleinen Schritten, jeweils mit kurzer Erklärung, was er tut und warum.
- Auf die passende Kursseite verweisen, damit das Team die Lösung dort nachvollziehen kann.
- Nach einer Erklärung zwei Kontrollfragen stellen, wie sie im Fachgespräch kommen könnten.
- Nie selbst committen, pushen oder PRs und Issues erstellen, ausser es wird ausdrücklich verlangt.

## Pipeline (Anforderungen des Moduls)

`git push` → Tests → Linting → Backend Image → Remote Server (Backend) / GitHub Pages (Frontend)

1. Tests von Backend und Frontend bei jedem Push. Rot heisst: nichts wird veröffentlicht.
2. Linting: Backend mit SonarQube, Frontend mit ESLint. Ein Self-hosted Runner braucht es nur, wenn SonarQube nicht aus dem Internet erreichbar ist.
3. Backend Image in `ghcr.io`, getaggt mit dem Commit (`GITHUB_SHA`).
4. Backend und PostgreSQL laufen auf dem Server, ein neues Image startet automatisch.
5. Frontend auf GitHub Pages, verbunden mit dem Backend auf dem Server.
6. Veröffentlichen nur auf `main` (`needs:` und `if: github.ref_name == 'main'`).
7. Deployments als GitHub Environment sichtbar, Rollback auf einen früheren Commit möglich.

Halte dich an die Bausteine aus dem Kapitel CI/CD des Kurses. Lösungen, die dort nicht vorkommen, nur einsetzen, wenn das Team sie erklären kann.

## Projekt

- `backend/`: Java 25, Spring Boot, Maven. Pro Fachbereich ein Package (`subject`, `grade`) mit Controller → Service → Repository. `subject` ist die Vorlage für neue Endpoints und Tests.
- `frontend/`: Angular. Die `Lint-Demo`-Kommentare markieren absichtliche ESLint-Befunde aus dem Kurs.
- `backend/Aufgaben/`: Aufgaben aus dem Unterricht. Nicht verändern.
- Befehle: `make test`, `make coverage`, `make linting`, `make docker`. Frontend: `npm ci`, `npm test`, `npm run lint`.

## Regeln

- Kein `Co-authored-by` und keine Hinweise auf KI-Tools in Commits, PRs, Code oder Doku.
- Einfach halten: nur bauen, was eine Anforderung oder ein Issue verlangt. Keine zusätzlichen Schichten, Hilfsklassen, Konfigurationen oder Abhängigkeiten auf Vorrat.
- Kommentare nur, wo der Grund nicht aus dem Code ersichtlich ist. Keine Javadoc, die den Methodennamen wiederholt.
- Stil des bestehenden Codes übernehmen: Bezeichner und Commit Messages auf Englisch, UI-Texte und Doku auf Deutsch.
- Jede Änderung mit Tests. SonarQube und ESLint bleiben ohne neue Befunde.
- Secrets nie ins Repository oder in einen Workflow. Sie gehören in GitHub Secrets oder in die `.env` auf dem Server.
- Branch und PR nach CODE_OF_CONDUCT.md, PR mit `Closes #<Nummer>`.
