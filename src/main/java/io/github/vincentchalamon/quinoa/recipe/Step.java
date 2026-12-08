package io.github.vincentchalamon.quinoa.recipe;

import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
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

    static Optional<Duration> totalDuration(List<Step> steps) {
        if (steps.isEmpty()) {
            return Optional.empty();
        }

        Duration totalDuration =
                steps.stream().map(Step::duration).filter(Objects::nonNull).reduce(Duration.ZERO, Duration::plus);

        if (totalDuration.equals(Duration.ZERO)) {
            return Optional.empty();
        }

        return Optional.of(totalDuration);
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
