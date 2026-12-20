package com.example.backend.controller;

import com.example.backend.model.Exercise;
import com.example.backend.repository.ExerciseRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class ExerciseController {
    private final ExerciseRepository exerciseRepository;

    public ExerciseController(ExerciseRepository exerciseRepository) {
        this.exerciseRepository = exerciseRepository;
    }

    @GetMapping("/api/exercises")
    public List<Exercise> findAll() {
        return exerciseRepository.findAll();
    }
}
