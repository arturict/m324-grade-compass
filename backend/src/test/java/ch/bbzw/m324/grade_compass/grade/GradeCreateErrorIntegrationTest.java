package ch.bbzw.m324.grade_compass.grade;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * Belegt den HTTP-Status des Fehlerfalls. MockMvc fuehrt keinen ERROR-Dispatch durch, eine
 * nicht abgefangene Exception kommt dort als geworfene NestedServletException im Test an und
 * nicht als HTTP 500. Darum laeuft der Test gegen einen echten Server (RANDOM_PORT).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class GradeCreateErrorIntegrationTest {

    @LocalServerPort
    private int port;

    @MockitoBean(name = "gradeRepository")
    private GradeRepository repository;

    private final HttpClient client = HttpClient.newHttpClient();

    private HttpResponse<String> postGrade(String body) throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/api/grades"))
                .header("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void create_whenRepositorySaveFails_respondsWithServerError() throws IOException, InterruptedException {
        when(repository.save(any(Grade.class))).thenThrow(new DataAccessResourceFailureException("db down"));

        HttpResponse<String> response = postGrade("{\"subjectId\":1,\"value\":5.5}");

        assertThat(response.statusCode())
                .as("HTTP-Status bei Speicherfehler")
                .isEqualTo(500);
        assertThat(response.body())
                .as("Antwortkoerper bei Speicherfehler")
                .doesNotContain("\"id\":0");
    }

    @Test
    void create_whenRepositorySaveSucceeds_respondsWithCreated() throws IOException, InterruptedException {
        when(repository.save(any(Grade.class))).thenAnswer(invocation -> invocation.getArgument(0));

        HttpResponse<String> response = postGrade("{\"subjectId\":1,\"value\":5.5}");

        // Der Mock gibt die Entitaet unveraendert zurueck (id 0); fuer den Erfolgsfall zaehlt
        // hier der Status 201, der den Fehlerfall von einem Fehler unterscheidet.
        assertThat(response.statusCode()).isEqualTo(201);

        GradeResponse body = new ObjectMapper().readValue(response.body(), GradeResponse.class);
        assertThat(body.subjectId())
                .as("Fach im Antwortkoerper")
                .isEqualTo(1L);
        assertThat(body.value())
                .as("Note im Antwortkoerper")
                .isEqualTo(5.5);
    }

    @Test
    void create_withValueOutOfRange_respondsWithBadRequest() throws IOException, InterruptedException {
        HttpResponse<String> response = postGrade("{\"subjectId\":1,\"value\":7.0}");

        assertThat(response.statusCode()).isEqualTo(400);
    }
}
