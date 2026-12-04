"""Inspect Apple export CSV schemas without assuming what constitutes a play."""
import argparse
import csv
import io
import json
from pathlib import Path
import zipfile


def inspect_csv(stream, name):
    reader = csv.reader(stream, strict=True)
    headers = next(reader, [])
    populated = [0] * len(headers)
    rows = malformed = 0
    for row in reader:
        if not row or not any(value.strip() for value in row):
            continue
        rows += 1
        if len(row) != len(headers):
            malformed += 1
        for index, value in enumerate(row[:len(headers)]):
            populated[index] += bool(value.strip())
    return {
        "file": name,
        "rows": rows,
        "rowsWithUnexpectedColumnCount": malformed,
        "columns": [
            {"name": header, "nonEmptyRows": count}
            for header, count in zip(headers, populated)
        ],
    }


def inspect_path(path):
    if path.is_dir():
        for child in sorted(path.rglob('*')):
            if child.is_file() and child.suffix.lower() in {'.csv', '.zip'}:
                yield from inspect_path(child)
    elif path.suffix.lower() == '.zip':
        # Read CSV members in place; never extract archive paths to disk.
        with zipfile.ZipFile(path) as archive:
            for member in archive.infolist():
                if not member.is_dir() and member.filename.lower().endswith('.csv'):
                    try:
                        with archive.open(member) as raw:
                            with io.TextIOWrapper(raw, encoding='utf-8-sig', newline='') as stream:
                                yield inspect_csv(stream, f'{path.name}/{member.filename}')
                    except (UnicodeError, csv.Error) as error:
                        yield {"file": member.filename, "error": type(error).__name__}
    elif path.suffix.lower() == '.csv':
        try:
            with path.open(encoding='utf-8-sig', newline='') as stream:
                yield inspect_csv(stream, path.name)
        except (UnicodeError, csv.Error) as error:
            yield {"file": path.name, "error": type(error).__name__}
    else:
        raise ValueError('Choose a CSV, ZIP, or directory containing extracted export files.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('path', type=Path)
    args = parser.parse_args()
    if not args.path.exists():
        parser.error('The input path does not exist.')
    files = list(inspect_path(args.path))
    print(json.dumps({
        "files": files,
        "notes": [
            "Reports column names and non-empty counts; excludes individual row values.",
            "Rows are records, not verified completed song plays.",
            "Nested ZIP files are not inspected. Unzip the outer archive if needed.",
            "Reading a folder containing both a ZIP and its extracted CSVs lists both copies.",
            "Verify timestamp semantics, duration units, event types, and duplicates against Apple's file guide before calculating facts.",
        ],
    }, indent=2))
    if not files:
        parser.exit(1, 'No CSV files found. Extract any nested ZIP archives and try again.\n')


if __name__ == '__main__':
    main()
