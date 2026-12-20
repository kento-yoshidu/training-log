package com.example.backend.repository;

import com.example.backend.model.WorkoutSet;
import com.example.backend.model.WorkoutSetRequest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.util.List;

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

    public List<WorkoutSet> find(Long exerciseId) {
        return jdbcClient.sql("""
                SELECT
                  ws.id,
                  ws.performed_on,
                  ws.exercise_id,
                  e.name AS exercise_name,
                  ws.weight_kg,
                  ws.reps
                FROM workout_sets ws
                JOIN exercises e on e.id = ws.exercise_id
                WHERE CAST(:exerciseId AS BIGINT) IS NULL
                    OR ws.exercise_id = :exerciseId
                ORDER BY ws.performed_on DESC, ws.id
                """)
                .param("exerciseId", exerciseId)
                .query(WorkoutSet.class)
                .list();
    }
}
