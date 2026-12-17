# Angular-Frontend: Fehlerfall nach dem Entfernen einer Behelfsprüfung belegen

## Beobachtung

Im Task T3 (`frontend/src/app/grades/grades.ts`, Issue #29) fiel die Behelfsprüfung
`if (!created.id)` weg, weil das Backend im Fehlerfall jetzt mit einem Fehlerstatus antwortet. Der
Auftrag verlangte ausdrücklich, den Fehlerfall zu belegen, erlaubte aber keinen neuen Test
(Issue #42). Ausserdem gab es in der Arbeitskopie kein `node_modules`, `npm run lint` und
`npm test` liefen also gar nicht.

Belegt mit einer temporären Prüfdatei, die nach dem Lauf gelöscht wurde (Projekt
`m324-grade-compass`, Angular 22, Vitest über `ng test`):

1. Abhängigkeiten zuerst: `npm ci` (nur wenn `node_modules` fehlt). `npm ci` verändert
   `package-lock.json` nicht; das Verzeichnis ist gitignoriert. Lint und Test laufen danach ohne
   weitere Schritte, auch wenn npm die `install`-Skripte von `esbuild` blockiert hat.
2. HTTP-Fehlerstatus gezielt erzeugen: `HttpTestingController.flush('…', { status: 500, statusText:
   'Internal Server Error' })`. Der Angular-`HttpClient` schaltet bei jedem Status ausser 2xx in
   den Fehlerzweig des `subscribe`, nicht in den Erfolgszweig – das ist der Punkt, an dem eine
   entfernte ID-Prüfung unwirksam würde.
3. Komponente mit `TestBed.createComponent(...)` und `provideRouter([])` aufbauen (die Seite injiziert
   `ActivatedRoute`), die geschützten Felder über `fixture.componentInstance as unknown as Probe`
   setzen, damit kein `@ts-expect-error` nötig ist.
4. Sichtbarkeit im DOM prüfen, nicht nur im Signal: die Fehlermeldung steht in
   `p.error[role=alert]`, der Erfolgsfall zeigt die neue Note in `ul li`.

## Vorschlag

Im Skill `clean-code` einen Abschnitt „Web-Layer im Frontend (Angular)“ ergänzen, analog zu den
vorhandenen Abschnitten für Go:

1. Fehlerstatus im Frontend: der `HttpClient` behandelt jeden Status ausser 2xx als Fehler. Eine
   Prüfung auf einen Ersatzwert im Erfolgszweig (`id 0`, `null` als „nicht gespeichert“) ist eine
   Behelfslösung für ein verschluckendes Backend und gehört entfernt, sobald das Backend den Fehler
   mit einem Fehlerstatus beantwortet.
2. Wenn ein Test zur Belegung nötig ist, aber nicht Teil des Auftrags: temporäre Prüfdatei
   anlegen, laufen lassen, wieder löschen und im Bericht als Beleg ausweisen – statt den Test
   stillschweigend wegzulassen oder dem Auftrag zu widersprechen.
3. Verhaltensänderungen immer mit einer Gegenprobe gegen den Vorzustand belegen (alte Datei
   einspielen, derselbe Test muss jetzt rot sein).

## Begründung

Der Skill `clean-code` regelt den Web-Layer bisher nur für Go und Java/Spring. Für Angular-Projekte
fehlt die Grundregel, dass der `HttpClient` den Fehlerfall schon trägt und dass eine
Ersatzwert-Prüfung im Erfolgszweig nur den verschluckten Fehler kaschiert. Der Weg über eine
temporäre Prüfdatei kostet Minuten und liefert trotzdem einen Beleg, ohne den Scope des Auftrags
zu weiten.
