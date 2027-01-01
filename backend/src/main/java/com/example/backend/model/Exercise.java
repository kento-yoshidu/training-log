package com.example.backend.model;

public record Exercise(
        Long id,
        String name,
        Long muscleGroupId,
        String muscleGroupName) {}
