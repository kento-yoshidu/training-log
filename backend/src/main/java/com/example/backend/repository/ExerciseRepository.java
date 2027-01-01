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
        return jdbcClient.sql("""
            SELECT
              e.id,
              e.name,
              e.muscle_group_id,
              m.name AS muscle_group_name
            FROM exercises e
            INNER JOIN muscle_groups m ON m.id = e.muscle_group_id
            ORDER BY e.id
            """)
                .query(Exercise.class)
                .list();
    }
}
