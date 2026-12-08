package io.github.vincentchalamon.quinoa.recipe;

import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.jspecify.annotations.Nullable;

record Step(String text, @Nullable Duration duration) {
    Step {
        Objects.requireNonNull(text, "Step text cannot be null.");

        if (text.isBlank()) {
            throw new IllegalArgumentException("Step text cannot be blank.");
        }
        text = text.strip();

        if (duration != null && (duration.isZero() || duration.isNegative())) {
            throw new IllegalArgumentException(
                    "Step duration must be a positive number, got \"%s\".".formatted(duration));
        }
    }

    public static Duration totalDuration(List<Step> steps) {
        if (steps.isEmpty()) {
            throw new IllegalArgumentException("List of steps is empty.");
        }

        Duration totalDuration = steps.stream()
                .map(step -> step.duration())
                .filter(Objects::nonNull)
                .reduce(Duration.ZERO, Duration::plus);

        if (totalDuration.equals(Duration.ZERO)) {
            throw new IllegalArgumentException("Step duration is empty.");
        }

        return totalDuration;
    }

    @Override
    public String toString() {
        if (duration == null) {
            return text;
        }

        return String.format(
                "%s (%s)",
                text,
                duration.toString()
                        .substring(2)
                        .replaceAll("(\\d[HMS])(?!$)", "$1 ")
                        .toLowerCase(Locale.ROOT));
    }
}
