CREATE TABLE exercises(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE workout_sets(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    performed_on DATE NOT NULL,
    exercise_id BIGINT NOT NULL REFERENCES exercises(id),
    weight_kg NUMERIC(5, 2) NOT NULL,
    reps INTEGER NOT NULL
);

INSERT INTO exercises (name) VALUES
    ('ダンベルプレス'),
    ('ナローベンチプレス');
