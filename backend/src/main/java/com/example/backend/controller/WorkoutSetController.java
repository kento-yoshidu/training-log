package com.example.backend.controller;

import com.example.backend.model.WorkoutSetRequest;
import com.example.backend.repository.WorkoutSetRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class WorkoutSetController {
    private final WorkoutSetRepository workoutSetRepository;

    public WorkoutSetController(WorkoutSetRepository workoutSetRepository) {
        this.workoutSetRepository = workoutSetRepository;
    }

    @PostMapping("/api/workout-sets")
    @ResponseStatus(HttpStatus.CREATED)
    public void create(@Valid @RequestBody WorkoutSetRequest request) {
        workoutSetRepository.create(request);
    }
}
