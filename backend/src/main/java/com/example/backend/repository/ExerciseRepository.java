package com.example.backend.repository;

import com.example.backend.model.Exercise;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class ExerciseRepository {
    private final JdbcClient jdbcClient;

    public ExerciseRepository(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    public List<Exercise> findAll() {
        return jdbcClient.sql(
                "SELECT id, name FROM exercises ORDER BY id"
        )
                .query(Exercise.class)
                .list();
    }
}
