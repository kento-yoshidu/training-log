package com.example.backend.model;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.time.LocalDate;
import java.math.BigDecimal;

public record WorkoutSetRequest(
        @NotNull LocalDate performedOn,
        @NotNull Long exerciseId,
        @NotNull @PositiveOrZero @Digits(integer = 3, fraction = 2) BigDecimal weightKg,
        @NotNull @Positive Integer reps
) {
}
