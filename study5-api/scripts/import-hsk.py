"""Run python scripts/import-hsk.py [--check] with the local Docker database."""
import argparse
import csv
import io
import subprocess
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile


def read_rows():
    path = Path(__file__).resolve().parents[1] / "data/hsk-1-3.xlsx"
    with ZipFile(path) as book:
        strings = []
        if "xl/sharedStrings.xml" in book.namelist():
            strings = ["".join(si.itertext()) for si in ET.fromstring(book.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(book.read("xl/worksheets/sheet1.xml"))
    for row in sheet.findall(".//{*}sheetData/{*}row"):
        values = {}
        for cell in row.findall("{*}c"):
            col = cell.get("r").rstrip("0123456789")
            value = cell.findtext("{*}v", "")
            if cell.get("t") == "s":
                value = strings[int(value)]
            elif cell.get("t") == "inlineStr":
                value = "".join(cell.find("{*}is").itertext())
            if cell.find("{*}f") is not None or cell.get("t") == "e":
                raise ValueError(cell.get("r"))
            values[col] = value.strip()
        if any(values.values()):
            yield [values.get(col, "") for col in "ABCDEF"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Test in a temporary table")
    args = parser.parse_args()
    rows = read_rows()
    if next(rows, None) != "chinese pinyin vietnameseMeaning level sense partOfSpeech".split():
        raise ValueError("Unexpected Excel headers")
    data = io.StringIO()
    writer = csv.writer(data, quoting=csv.QUOTE_ALL, lineterminator="\n")
    for i, row in enumerate(rows, 2):
        if not all(row[:5]) or row[3] not in ("HSK1", "HSK2", "HSK3") or int(row[4]) < 1:
            raise ValueError(f"Invalid record {i}")
        writer.writerow(row)
    if not data.tell():
        raise ValueError("Empty workbook")
    sql = "BEGIN;\n"
    if args.check:
        sql += "CREATE TEMP TABLE vocabularies (LIKE public.vocabularies INCLUDING ALL);\n"
    sql += """CREATE TEMP TABLE incoming (
        chinese text, pinyin text, meaning text, level text, sense smallint, pos text,
        PRIMARY KEY (chinese, sense)
    ) ON COMMIT DROP;
COPY incoming FROM STDIN WITH (FORMAT csv);
"""
    sql += data.getvalue() + "\\.\n"
    sql += """
INSERT INTO vocabularies (chinese, pinyin, vietnamese_meaning, level, sense, part_of_speech)
SELECT chinese, pinyin, meaning, level, sense, NULLIF(pos, '') FROM incoming
ON CONFLICT (chinese, sense) DO UPDATE
SET part_of_speech = EXCLUDED.part_of_speech, updated_at = now()
WHERE vocabularies.part_of_speech IS NULL AND EXCLUDED.part_of_speech IS NOT NULL
  AND vocabularies.pinyin = EXCLUDED.pinyin AND vocabularies.deleted_at IS NULL;
SELECT level, count(*), count(part_of_speech) AS classified, count(*) FILTER (WHERE part_of_speech='adverb') AS adverbs
FROM vocabularies WHERE deleted_at IS NULL GROUP BY level ORDER BY level;
"""
    sql += "ROLLBACK;" if args.check else "COMMIT;"
    subprocess.run(["docker", "exec", "-i", "wms-postgres", "psql", "-X", "-v",
                    "ON_ERROR_STOP=1", "-U", "postgres", "-d", "wms"],
                   input=sql.encode("utf-8"), check=True)


if __name__ == "__main__":
    main()
