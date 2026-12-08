package io.github.vincentchalamon.quinoa.recipe;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class StepTest {
    @SuppressWarnings("NullAway")
    @Test
    void rejectsNullText() {
        assertThatThrownBy(() -> new Step(null, null))
                .isInstanceOf(NullPointerException.class)
                .hasMessage("Step text cannot be null.");
    }

    @ParameterizedTest
    @CsvSource(value = {"''", "' '"})
    void rejectsBlankText(String text) {
        assertThatThrownBy(() -> new Step(text, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Step text cannot be blank.");
    }

    @ParameterizedTest
    @CsvSource(value = {"PT-1M", "PT0S"})
    void rejectsNegativeOrZeroDuration(Duration duration) {
        assertThatThrownBy(() -> new Step("Préchauffer le four à 180 °C.", duration))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Step duration must be a positive number, got \"%s\".".formatted(duration));
    }

    @CsvSource(
            value = {
                "Préchauffer le four à 180 °C, PT10M, Préchauffer le four à 180 °C (10m)",
                // Test that text is stripped
                "'Cuire au four ', PT1H, Cuire au four (1h)",
                // Test with text without duration
                "Mélanger la salade, null, Mélanger la salade"
            },
            nullValues = "null")
    @ParameterizedTest
    void toStringReturnsExpectedStrippedString(String text, Duration duration, String expected) {
        Step step = new Step(text, duration);

        assertThat(step.toString()).isEqualTo(expected);
    }

    @Test
    void totalDurationReturnsExpectedTotalDuration() {
        Step step1 = new Step("Préchauffer le four à 180 °C.", Duration.ofMinutes(10));
        Step step2 = new Step("Faire cuire les lasagnes.", Duration.ofMinutes(30));
        Step step3 = new Step("Laisser reposer les lasagnes.", Duration.ofMinutes(5));
        Step step4 = new Step("Déguster les lasagnes.", null);

        assertThat(Step.totalDuration(List.of(step1, step2, step3, step4))).isEqualTo(Duration.ofMinutes(45));
    }

    @Test
    void totalDurationReturnsAnErrorWhenGivenNullDurationSteps() {
        Step step1 = new Step("Préchauffer le four à 180 °C.", null);
        Step step2 = new Step("Faire cuire les lasagnes.", null);
        Step step3 = new Step("Laisser reposer les lasagnes.", null);
        Step step4 = new Step("Déguster les lasagnes.", null);

        assertThatThrownBy(() -> Step.totalDuration(List.of(step1, step2, step3, step4)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Step duration is empty.");
    }

    @Test
    void totalDurationReturnsAnErrorWhenGivenEmptyList() {
        assertThatThrownBy(() -> Step.totalDuration(Collections.emptyList()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("List of steps is empty.");
    }
}
