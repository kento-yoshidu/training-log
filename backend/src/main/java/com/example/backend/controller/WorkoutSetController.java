package com.example.backend.controller;

import com.example.backend.model.WorkoutSet;
import com.example.backend.model.WorkoutSetRequest;
import com.example.backend.repository.WorkoutSetRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class WorkoutSetController {
    private final WorkoutSetRepository workoutSetRepository;

    public WorkoutSetController(WorkoutSetRepository workoutSetRepository) {
        this.workoutSetRepository = workoutSetRepository;
    }

    @GetMapping("/api/workout-sets")
    public List<WorkoutSet> find(@RequestParam(required = false) Long exerciseId)  {
        return workoutSetRepository.find(exerciseId);
    }

    @PostMapping("/api/workout-sets")
    @ResponseStatus(HttpStatus.CREATED)
    public void create(@Valid @RequestBody WorkoutSetRequest request) {
        workoutSetRepository.create(request);
    }

}
