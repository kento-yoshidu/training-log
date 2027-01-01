CREATE TABLE muscle_groups(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

INSERT INTO muscle_groups (name) VALUES
    ('大胸筋'),
    ('上腕三頭筋');

ALTER TABLE exercises
    ADD COLUMN muscle_group_id BIGINT REFERENCES muscle_groups(id);

UPDATE exercises SET muscle_group_id = (SELECT id FROM muscle_groups WHERE name = '大胸筋')
    WHERE name = 'ダンベルプレス';

UPDATE exercises SET muscle_group_id = (SELECT id FROM muscle_groups WHERE name = '上腕三頭筋')
    WHERE name = 'ナローベンチプレス';

ALTER TABLE exercises
    ALTER COLUMN muscle_group_id SET NOT NULL;
