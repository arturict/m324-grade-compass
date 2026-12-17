# Java/Spring: HTTP-Status einer nicht abgefangenen Exception belegen

## Beobachtung

Im Task T1 (`GradeService.create`, Issue #29) musste belegt werden, dass eine Exception aus
`repository.save` beim Aufrufer ankommt und der Client einen 5xx-Status sieht. Das ist mit
MockMvc nicht direkt beweisbar: MockMvc führt keinen ERROR-Dispatch durch, eine nicht
abgefangene Exception im Controller kommt als geworfene `NestedServletException` im Test an
statt als HTTP 500. Ein Test mit `status().isInternalServerError()` schlägt deshalb fehl, obwohl
der echte Server 500 antwortet.

Drei Rezepte, die zusammen den Beleg tragen (Spring Boot 4.1.2, Java 25, Projekt
`m324-grade-compass`):

1. Echter Server statt MockMvc:
   `@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)`, Port über
   `@Value("${local.server.port}")`, Request mit `java.net.http.HttpClient` gegen
   `http://localhost:<port>/api/grades`. `TestRestTemplate` ist in diesem Projekt nicht auf dem
   Classpath (`org.springframework.boot.test.web.client` existiert in Boot 4.1.2 nicht) – mit
   `HttpClient` bleibt der Diff ohne neue Abhängigkeit.
2. Spring-Data-Repository ersetzen: `@MockitoBean(name = "gradeRepository")`. Mit `@Autowired`
   greift der echte JPA-Proxy, und schon der Stubbing-Aufruf
   `when(repository.save(any(Grade.class)))` läuft in die Datenbank
   (`InvalidDataAccessApiUsageException: Entity must not be null`).
3. Gegenprobe: dieselbe Testklasse gegen die alte Datei-Fassung laufen lassen. Mit leerem
   `catch` antwortet der Fehlerfall 201 statt 500, der Test schlägt mit `expected: 500` fehl –
   damit ist die Verhaltensänderung belegt und nicht nur behauptet.

Belegt (Lauf in Kopie `/tmp/kilo/t1-verify`, Repo-Stand `68231cb`):

- Nach der Änderung: `mvn -B -f backend/pom.xml test -Dtest=TempGradeRealServerTest` →
  `Tests run: 3, Failures: 0, Errors: 0` (500 bei Speicherfehler, 201 im Erfolgsfall, 400 bei
  Wert ausserhalb 1–6).
- Gegenprobe mit der alten `GradeService.java`: derselbe Lauf →
  `Tests run: 3, Failures: 1` mit `expected: 500` im Fehlerfall; die beiden anderen Fälle
  bleiben grün.
- MockMvc-Variante `@WebMvcTest(GradeController.class)` + `@Import(GradeService.class)`:
  Der Fehlerfall endet mit `Servlet Request processing failed:
  org.springframework.dao.DataAccessResourceFailureException: db down` – die Exception erreicht
  den Aufrufer, wird aber nicht zu einer 500-Antwort.

## Vorschlag

Im Skill `clean-code` einen Abschnitt „Web-Layer in Java (Spring Boot)“ ergänzen, analog zum
vorhandenen Abschnitt „Web-Layer in Go“:

1. Unbehandelte Exception im Controller: MockMvc wirft sie dem Test entgegen, der echte Server
   antwortet mit 500. Für den Statusbeleg deshalb `@SpringBootTest(webEnvironment = RANDOM_PORT)`
   mit `java.net.http.HttpClient` über `${local.server.port}` verwenden.
2. Spring-Data-Repository im Test mit `@MockitoBean(name = "<beanName>")` ersetzen, nicht mit
   `@Autowired` – sonst schreibt der Stubbing-Aufruf in die echte Datenbank.
3. Verhaltensänderungen immer mit einer Gegenprobe gegen den Vorzustand belegen (alte Datei
   einspielen, derselbe Test muss jetzt rot sein), nicht nur mit dem grünen Lauf nach der
   Änderung.

## Begründung

Der Skill `clean-code` regelt den Web-Layer bisher nur für Go. Projekte mit Spring Boot
brauchen dieselbe Sorgfalt, und die drei Stolpersteine (MockMvc wirft statt 500,
Stubbing gegen die echte Datenbank, `TestRestTemplate` fehlt in Boot 4) kosten sonst in jedem
Auftrag mit „Fehler nicht verschlucken“ erneut Zeit. Der Beleg über die Gegenprobe ist
zudem der einzige, der zeigt, dass sich das Verhalten wirklich geändert hat.
