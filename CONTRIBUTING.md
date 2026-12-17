# Regeln im Alltag

1. **Vor dem Arbeiten pullen.** Jede Arbeitssitzung beginnt mit `git pull`.
2. **Oft und klein committen.** Ein Commit enthält eine zusammengehörende Änderung mit einer verständlichen Beschreibung (siehe [Commit](https://infmod.gitlab.io/m324/versioning/git/commit/index.html)).
3. **Oft pushen.** Je länger Änderungen nur lokal liegen, desto grösser wird der Konflikt. Mindestens am Ende jeder Arbeitssitzung wird gepusht.
4. **Ein Branch pro Arbeitspaket.** Grössere Änderungen entstehen auf einem eigenen Branch, z. B. `ci/tests`, `ci/lint` oder `feature/grade-delete` (siehe [Branch](https://infmod.gitlab.io/m324/versioning/git/branch/index.html)). Über einen Pull Request mit `Closes #<Nummer>` wird nach `main` gemergt. Eine andere Person prüft ihn vorher.
5. **Nicht ganze Dateien umformatieren.** Funktionen wie *Reformat Code* oder *Optimize Imports* auf das ganze Projekt verändern Dateien der anderen. Sie werden nur auf die eigenen Dateien angewendet.
6. **Generierte Dateien nicht von Hand mergen.** Gibt es einen Konflikt in `package-lock.json`, wird die Version von `main` übernommen und `npm install` erneut ausgeführt.

Quelle: [Zusammenarbeit](https://infmod.gitlab.io/m324/cicd/notenkompass/zusammenarbeit/index.html)

## Änderungen mit Make prüfen

Für jedes Issue die passenden Ziele im Projektstamm ausführen und die Ergebnisse im Pull Request angeben. Neue Prüfungen als Make-Ziel ergänzen.

- **Frontend** – Nach dem Klonen oder bei geänderter `package-lock.json` einmal `make frontend-install` ausführen (getestet mit Node.js 24). `make frontend-check` bündelt `make eslint`, `make frontend-test` und `make frontend-build`.
- **Backend** – `make test` führt die Tests mit Maven und JDK 25 aus. Für die Codeanalyse gibt es `make checkstyle`, `make pmd` und `make spotbugs`.
- **Gesamtes Projekt** – `make linting` kombiniert die drei Backend-Analysen mit ESLint.
