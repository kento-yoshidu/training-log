package com.example.backend.repository;

import com.example.backend.model.WorkoutSetRequest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class WorkoutSetRepository {
    private final JdbcClient jdbcClient;

    public WorkoutSetRepository(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    public void create(WorkoutSetRequest request) {
        jdbcClient.sql("""
                INSERT INTO workout_sets
                    (performed_on,
                    exercise_id,
                    weight_kg,
                    reps)
                VALUES
                    (:performedOn,
                    :exerciseId,
                    :weightKg,
                    :reps)""")
                .paramSource(request)
                .update();
    }
}
