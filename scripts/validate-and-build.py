#!/usr/bin/env python3
"""Validate the encyclopedia Markdown layer and compile public-index.json.

Zero third-party dependencies. Run from the repository root:

    python3 scripts/validate-and-build.py
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
PEOPLE_DIR = DATA / "people"
SOURCES_DIR = DATA / "sources"
STORIES_DIR = DATA / "stories"
PHOTOS_DIR = DATA / "photos"
INDEX_PATH = DATA / "public-index.json"

CONFIDENCE = {"confirmed", "likely", "family-story"}
SOURCE_TYPES = {
    "census",
    "civil-record",
    "manifest",
    "obituary",
    "gravestone",
    "podcast",
    "interview",
    "dna-match",
    "facebook",
    "newspaper",
    "family-tree",
}
ANSWERERS = {"Dad", "Joan", "Paul", "Nana", "Records"}
LIVING_BANNED_FIELDS = {
    "birth_date",
    "birth_year",
    "age",
    "phone",
    "email",
    "address",
}
PERSON_REQUIRED = [
    "id",
    "name",
    "birth_name",
    "married_names",
    "also_known_as",
    "living",
    "parents",
    "spouses",
    "children",
    "places",
    "sources",
    "confidence",
]
SOURCE_REQUIRED = [
    "id",
    "title",
    "type",
    "date_covered",
    "url",
    "people",
    "confidence",
]
STORY_REQUIRED = ["id", "title", "people", "sources", "confidence"]
PHOTO_REQUIRED = [
    "id",
    "people",
    "sources",
    "date_approx",
    "caption",
    "confidence",
]
DECEASED_OPTIONAL = ["birth_date", "birth_place", "death_date", "death_place"]

# Unique private living-person dates and phrases. Do not add deceased years here.
PRIVATE_LEAKS = [
    r"july\s*25,?\s*1966",
    r"25\s*july\s*1966",
    r"1966-07-25",
    r"march\s*18,?\s*1939",
    r"18\s*march\s*1939",
    r"1939-03-18",
    r"andrew borgese \(b\.\s*1966\)",
    r"dante borgese \(b\.\s*1999\)",
    r"anna borgese \(b\.\s*1939\)",
    r"gloria borgese \(b\.",
    r"turning 95",
    r"95th birthday",
    r"95 years old",
    r"assisted living",
    r"born in june 1929",
    r"nana.?s birth",
]

FRONTMATTER_RE = re.compile(r"\A---\n(.*?)\n---\n?(.*)\Z", re.S)
YOUTUBE_TS_RE = re.compile(
    r"https://(?:youtu\.be/|www\.youtube\.com/watch\?v=)[A-Za-z0-9_-]+(?:\?t=\d+)?"
)


def parse_scalar(raw: str):
    value = raw.strip()
    if value in {"true", "True"}:
        return True
    if value in {"false", "False"}:
        return False
    if value in {"null", "Null", "~", ""}:
        return None
    if value == "[]":
        return []
    if (value.startswith('"') and value.endswith('"')) or (
        value.startswith("'") and value.endswith("'")
    ):
        return value[1:-1]
    if re.fullmatch(r"-?\d+", value):
        return int(value)
    return value


def parse_frontmatter(text: str, path: Path):
    match = FRONTMATTER_RE.match(text)
    if not match:
        raise ValueError(f"{path}: missing YAML frontmatter")
    raw, body = match.group(1), match.group(2)
    data = {}
    current_list = None
    for line_no, line in enumerate(raw.splitlines(), start=2):
        if not line.strip() or line.strip().startswith("#"):
            continue
        if line.startswith("  - ") or line.startswith("- "):
            if current_list is None:
                raise ValueError(f"{path}:{line_no}: list item without a key")
            item = line.split("- ", 1)[1]
            data[current_list].append(parse_scalar(item))
            continue
        if ":" not in line:
            raise ValueError(f"{path}:{line_no}: expected key: value")
        key, rest = line.split(":", 1)
        key = key.strip()
        rest = rest.strip()
        if rest == "":
            data[key] = []
            current_list = key
        else:
            data[key] = parse_scalar(rest)
            current_list = None
    return data, body


def load_markdown_dir(directory: Path, errors: list[str]):
    items = []
    if not directory.exists():
        errors.append(f"missing directory {directory.relative_to(ROOT)}")
        return items
    for path in sorted(directory.glob("*.md")):
        if path.name.lower() == "readme.md":
            continue
        try:
            meta, body = parse_frontmatter(path.read_text(encoding="utf-8"), path)
        except ValueError as exc:
            errors.append(str(exc))
            continue
        items.append((path, meta, body))
    return items


def require_fields(kind: str, path: Path, meta: dict, required: list[str], errors: list[str]):
    for field in required:
        if field not in meta:
            errors.append(f"{path.relative_to(ROOT)} missing field {field}")
    if "confidence" in meta and meta["confidence"] not in CONFIDENCE:
        errors.append(
            f"{path.relative_to(ROOT)} has invalid confidence {meta.get('confidence')!r}"
        )
    if meta.get("id") and path.stem != meta["id"] and path.name != "README.md":
        errors.append(
            f"{path.relative_to(ROOT)} filename does not match id {meta.get('id')!r}"
        )


def as_list(value):
    if value is None:
        return []
    if isinstance(value, list):
        return value
    return [value]


def scan_private_leaks(paths: list[Path], errors: list[str]):
    for path in paths:
        if not path.is_file():
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        lowered = text.lower()
        for pattern in PRIVATE_LEAKS:
            if re.search(pattern, lowered):
                errors.append(
                    f"private living detail leaked in {path.relative_to(ROOT)} ({pattern})"
                )


def main() -> int:
    errors: list[str] = []
    people_files = load_markdown_dir(PEOPLE_DIR, errors)
    source_files = load_markdown_dir(SOURCES_DIR, errors)
    story_files = load_markdown_dir(STORIES_DIR, errors)
    photo_files = load_markdown_dir(PHOTOS_DIR, errors)

    people = {}
    sources = {}
    stories = {}
    photos = {}

    for path, meta, body in people_files:
        require_fields("person", path, meta, PERSON_REQUIRED, errors)
        pid = meta.get("id")
        if not pid:
            continue
        if pid in people:
            errors.append(f"duplicate person id {pid}")
        people[pid] = {"meta": meta, "body": body, "path": path}
        living = meta.get("living")
        if living not in {True, False}:
            errors.append(f"{path.relative_to(ROOT)} living must be true or false")
        for field in ("parents", "spouses", "children", "places", "sources", "married_names", "also_known_as"):
            if field in meta and not isinstance(meta[field], list):
                errors.append(f"{path.relative_to(ROOT)} {field} must be a list")
        if not meta.get("birth_name"):
            errors.append(f"{path.relative_to(ROOT)} birth_name is required")
        married_names = as_list(meta.get("married_names"))
        name = meta.get("name") or ""
        if married_names and not any(married in name for married in married_names):
            errors.append(
                f"{path.relative_to(ROOT)} name {name!r} does not use a confirmed married name"
            )
        if living is True:
            for banned in LIVING_BANNED_FIELDS:
                if banned in meta:
                    errors.append(
                        f"living person {pid} has banned field {banned}"
                    )
            if re.search(r"\(\d{4}", name):
                errors.append(f"living person {pid} name includes a year: {name}")
            if re.search(r"\b(born|birth|died|death|age)\b", body, re.I):
                errors.append(
                    f"living person {pid} body mentions birth, death, or age"
                )
        elif living is False:
            if "(" not in name:
                errors.append(
                    f"deceased person {pid} name should include years or a place qualifier"
                )

    for path, meta, body in source_files:
        require_fields("source", path, meta, SOURCE_REQUIRED, errors)
        sid = meta.get("id")
        if not sid:
            continue
        if sid in sources:
            errors.append(f"duplicate source id {sid}")
        sources[sid] = {"meta": meta, "body": body, "path": path}
        if meta.get("type") not in SOURCE_TYPES:
            errors.append(
                f"{path.relative_to(ROOT)} has invalid type {meta.get('type')!r}"
            )
        if meta.get("type") == "podcast":
            if "youtu" not in body and "youtube.com" not in body:
                errors.append(f"podcast source {sid} needs YouTube links in the body")

    for path, meta, body in story_files:
        require_fields("story", path, meta, STORY_REQUIRED, errors)
        stid = meta.get("id")
        if not stid:
            continue
        if stid in stories:
            errors.append(f"duplicate story id {stid}")
        stories[stid] = {"meta": meta, "body": body, "path": path}

    for path, meta, body in photo_files:
        require_fields("photo", path, meta, PHOTO_REQUIRED, errors)
        phid = meta.get("id")
        if not phid:
            continue
        if phid in photos:
            errors.append(f"duplicate photo id {phid}")
        photos[phid] = {"meta": meta, "body": body, "path": path}
        file_field = meta.get("file")
        if file_field:
            asset = ROOT / str(file_field)
            if not asset.exists():
                errors.append(f"photo {phid} missing file {file_field}")

    people_ids = set(people)
    source_ids = set(sources)

    def resolve_people(where: str, ids):
        for pid in as_list(ids):
            if pid not in people_ids:
                errors.append(f"{where} cites missing person {pid}")

    def resolve_sources(where: str, ids):
        for sid in as_list(ids):
            if sid not in source_ids:
                errors.append(f"{where} cites missing source {sid}")

    for pid, item in people.items():
        meta = item["meta"]
        resolve_people(f"person {pid} parents", meta.get("parents"))
        resolve_people(f"person {pid} spouses", meta.get("spouses"))
        resolve_people(f"person {pid} children", meta.get("children"))
        resolve_sources(f"person {pid}", meta.get("sources"))
        for child in as_list(meta.get("children")):
            if child in people and pid not in as_list(people[child]["meta"].get("parents")):
                errors.append(f"{pid} lists child {child}, but {child} does not list parent {pid}")
        for parent in as_list(meta.get("parents")):
            if parent in people and pid not in as_list(people[parent]["meta"].get("children")):
                errors.append(f"{pid} lists parent {parent}, but {parent} does not list child {pid}")
        for spouse in as_list(meta.get("spouses")):
            if spouse in people and pid not in as_list(people[spouse]["meta"].get("spouses")):
                errors.append(f"{pid} lists spouse {spouse}, but {spouse} does not list spouse {pid}")

    for sid, item in sources.items():
        resolve_people(f"source {sid}", item["meta"].get("people"))

    for stid, item in stories.items():
        resolve_people(f"story {stid}", item["meta"].get("people"))
        resolve_sources(f"story {stid}", item["meta"].get("sources"))
        body = item["body"]
        if "youtu" in body or "youtube.com" in body:
            for url in YOUTUBE_TS_RE.findall(body):
                if "watch?v=" in url and "?t=" not in url and "t=" not in url:
                    # Episode landing pages are allowed; quoted lines should carry t=
                    pass

    for phid, item in photos.items():
        resolve_people(f"photo {phid}", item["meta"].get("people"))
        resolve_sources(f"photo {phid}", item["meta"].get("sources"))

    questions_path = DATA / "open-questions.md"
    if not questions_path.exists():
        errors.append("missing data/open-questions.md")
        questions_body = ""
        questions_meta = {}
    else:
        try:
            questions_meta, questions_body = parse_frontmatter(
                questions_path.read_text(encoding="utf-8"), questions_path
            )
        except ValueError as exc:
            errors.append(str(exc))
            questions_meta, questions_body = {}, ""
        if questions_meta.get("id") != "open-questions":
            errors.append("data/open-questions.md id must be open-questions")
        resolve_people("open-questions", questions_meta.get("people"))
        resolve_sources("open-questions", questions_meta.get("sources"))
        for match in re.finditer(r"who_can_answer:\s*\[(.*?)\]", questions_body):
            names = [part.strip().strip("'\"") for part in match.group(1).split(",") if part.strip()]
            for name in names:
                if name not in ANSWERERS:
                    errors.append(f"open question has unknown answerer {name}")

    schema_path = DATA / "SCHEMA.md"
    if not schema_path.exists():
        errors.append("missing data/SCHEMA.md")
    photos_readme = PHOTOS_DIR / "README.md"
    if not photos_readme.exists():
        errors.append("missing data/photos/README.md")

    leak_paths = []
    for folder in (PEOPLE_DIR, SOURCES_DIR, STORIES_DIR, PHOTOS_DIR):
        if folder.exists():
            leak_paths.extend(folder.glob("*.md"))
    leak_paths.extend(
        [
            DATA / "open-questions.md",
            DATA / "SCHEMA.md",
            DATA / "public-index.json",
        ]
    )
    scan_private_leaks(leak_paths, errors)

    if errors:
        print("VALIDATION FAILED")
        for error in errors:
            print(f"- {error}")
        print(f"{len(errors)} error(s)")
        return 1

    public_people = []
    for pid, item in sorted(people.items()):
        meta = dict(item["meta"])
        entry = {
            "id": meta["id"],
            "name": meta["name"],
            "birth_name": meta.get("birth_name") or "",
            "married_names": as_list(meta.get("married_names")),
            "also_known_as": as_list(meta.get("also_known_as")),
            "living": meta["living"],
            "parents": as_list(meta.get("parents")),
            "spouses": as_list(meta.get("spouses")),
            "children": as_list(meta.get("children")),
            "places": as_list(meta.get("places")),
            "sources": as_list(meta.get("sources")),
            "confidence": meta["confidence"],
            "summary": item["body"].strip(),
        }
        if not meta["living"]:
            for field in DECEASED_OPTIONAL:
                if meta.get(field):
                    entry[field] = meta[field]
        public_people.append(entry)

    public_sources = []
    for sid, item in sorted(sources.items()):
        meta = item["meta"]
        public_sources.append(
            {
                "id": meta["id"],
                "title": meta["title"],
                "type": meta["type"],
                "date_covered": meta["date_covered"],
                "url": meta.get("url") or "",
                "people": as_list(meta.get("people")),
                "confidence": meta["confidence"],
                "summary": item["body"].strip(),
            }
        )

    public_stories = []
    for stid, item in sorted(stories.items()):
        meta = item["meta"]
        public_stories.append(
            {
                "id": meta["id"],
                "title": meta["title"],
                "people": as_list(meta.get("people")),
                "sources": as_list(meta.get("sources")),
                "confidence": meta["confidence"],
                "body": item["body"].strip(),
            }
        )

    public_photos = []
    for phid, item in sorted(photos.items()):
        meta = item["meta"]
        public_photos.append(
            {
                "id": meta["id"],
                "file": meta.get("file") or "",
                "people": as_list(meta.get("people")),
                "sources": as_list(meta.get("sources")),
                "date_approx": meta.get("date_approx"),
                "caption": meta.get("caption"),
                "confidence": meta["confidence"],
            }
        )

    index = {
        "generated_from": "data/people, data/sources, data/stories, data/photos",
        "privacy": "Living people are names and family links only. No living birth dates, ages, addresses, or contact details.",
        "counts": {
            "people": len(public_people),
            "sources": len(public_sources),
            "stories": len(public_stories),
            "photos": len(public_photos),
        },
        "people": public_people,
        "sources": public_sources,
        "stories": public_stories,
        "photos": public_photos,
        "open_questions": questions_body.strip(),
    }
    INDEX_PATH.write_text(json.dumps(index, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Re-scan the compiled index for private leaks.
    post_errors: list[str] = []
    scan_private_leaks([INDEX_PATH], post_errors)
    if post_errors:
        print("VALIDATION FAILED")
        for error in post_errors:
            print(f"- {error}")
        return 1

    print("VALIDATION PASSED")
    print(f"people: {len(public_people)}")
    print(f"sources: {len(public_sources)}")
    print(f"stories: {len(public_stories)}")
    print(f"photos: {len(public_photos)}")
    print(f"wrote {INDEX_PATH.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
