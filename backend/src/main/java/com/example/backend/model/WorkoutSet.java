package com.example.backend.model;

import java.math.BigDecimal;
import java.time.LocalDate;

public record WorkoutSet(
        Long id,
        LocalDate performedOn,
        Long exerciseId,
        String exerciseName,
        BigDecimal weightKg,
        Integer reps
) {
}
