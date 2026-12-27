-- Run with psql from study5-api. Sources for hanzi, level and pinyin:
-- https://download.chinesetest.cn/newhsk-site/Syllabus/H_DG_1110.pdf
-- https://github.com/uranbekanarbaev/hsk-3.0-vocabulary-dataset
\set ON_ERROR_STOP on
BEGIN;
CREATE TEMP TABLE hsk_import (chinese text, pinyin text, meaning text, level text, sense smallint, PRIMARY KEY(chinese,sense)) ON COMMIT DROP;
\copy hsk_import FROM 'data/hsk-3.0-levels-1-3.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO vocabularies(chinese,pinyin,vietnamese_meaning,level,sense)
SELECT chinese,pinyin,meaning,level,sense FROM hsk_import
ON CONFLICT (chinese,sense) DO NOTHING;
DO $$
BEGIN
 IF (SELECT count(*) FROM hsk_import h JOIN vocabularies v
 ON (v.chinese,v.sense,v.pinyin,v.vietnamese_meaning,v.level) =
 (h.chinese,h.sense,h.pinyin,h.meaning,h.level) WHERE v.deleted_at IS NULL) <> 1000
 THEN RAISE EXCEPTION 'Expected 1000 matching HSK entries'; END IF;
END $$;
SELECT level,count(*) FROM vocabularies WHERE deleted_at IS NULL GROUP BY level ORDER BY level;
COMMIT;
