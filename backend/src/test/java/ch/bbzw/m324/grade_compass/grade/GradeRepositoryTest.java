package ch.bbzw.m324.grade_compass.grade;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
class GradeRepositoryTest {

    @Autowired
    private GradeRepository repository;

    @Autowired
    private EntityManager entityManager;

    @Test
    void save_assignsIdAndPersistsComment() {
        Grade grade = new Grade(1L, 5.5);
        grade.setComment("Prüfung");

        Long id = repository.saveAndFlush(grade).getId();
        entityManager.clear();

        assertThat(id).isPositive();
        assertThat(repository.findById(id)).get()
                .extracting(Grade::getComment)
                .isEqualTo("Prüfung");
    }
}
