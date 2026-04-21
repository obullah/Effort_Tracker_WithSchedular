import csv
import json
import os
import sys

from openpyxl import load_workbook


HEADER_HINTS = ("user", "name", "email", "assignee", "employee")


def normalize(value):
    if value is None:
        return ""
    return str(value).strip()


def dedupe(values):
    seen = set()
    result = []
    for value in values:
      normalized = value.casefold()
      if not value or normalized in seen:
          continue
      seen.add(normalized)
      result.append(value)
    return result


def choose_column(headers, rows):
    scored = []
    for idx, header in enumerate(headers):
        text = normalize(header).casefold()
        score = 0
        if any(hint in text for hint in HEADER_HINTS):
            score += 10
        non_empty = sum(1 for row in rows if idx < len(row) and normalize(row[idx]))
        score += non_empty
        scored.append((score, idx))

    scored.sort(reverse=True)
    return scored[0][1] if scored else 0


def extract_from_csv(file_path):
    with open(file_path, newline="", encoding="utf-8-sig") as handle:
        rows = list(csv.reader(handle))

    if not rows:
        return []

    headers = rows[0]
    data_rows = rows[1:] if len(rows) > 1 else []
    column_index = choose_column(headers, data_rows)

    return dedupe(
        normalize(row[column_index])
        for row in data_rows
        if column_index < len(row)
    )


def extract_from_workbook(file_path):
    workbook = load_workbook(file_path, read_only=True, data_only=True)
    sheet = workbook[workbook.sheetnames[0]]
    rows = []

    for row in sheet.iter_rows(values_only=True):
        normalized_row = [normalize(cell) for cell in row]
        if any(normalized_row):
            rows.append(normalized_row)

    if not rows:
        return []

    headers = rows[0]
    data_rows = rows[1:] if len(rows) > 1 else []
    column_index = choose_column(headers, data_rows)

    return dedupe(
        row[column_index]
        for row in data_rows
        if column_index < len(row)
    )


def main():
    if len(sys.argv) < 2:
        raise SystemExit("Missing file path")

    file_path = sys.argv[1]
    extension = os.path.splitext(file_path)[1].lower()

    if extension in (".csv", ".tsv"):
        users = extract_from_csv(file_path)
    else:
        users = extract_from_workbook(file_path)

    print(json.dumps({"users": users, "count": len(users)}))


if __name__ == "__main__":
    main()
