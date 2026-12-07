#!/usr/bin/env python3
"""Check the family data before a page is trusted.

Living people must stay names only. Every family fact needs a source and a
confidence label. Record files that the data points to must exist.
"""

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
CONFIDENCE = {"confirmed", "likely", "possible", "family-story"}
BANNED = [
    "assisted living",
    "barnard",
    "maternity",
    "four and a half",
    "4 and a half",
    "95th",
    "turning 95",
]


def load(name):
    return json.loads((DATA / name).read_text())


def main():
    people = load("people.json")
    unions = load("unions.json")
    sources = load("sources.json")
    images = load("images.json")
    timeline = load("timeline.json")
    groups = load("groups.json")
    errors = []
    source_ids = {item["id"] for item in sources}
    image_ids = {item["id"] for item in images}
    people_ids = set()

    blob = json.dumps({
        "people": people,
        "unions": unions,
        "timeline": timeline,
        "groups": groups,
    }).lower()
    for phrase in BANNED:
        if phrase in blob:
            errors.append(f"banned phrase in data: {phrase}")

    def need_sources(where, source_ids_on_fact):
        if not source_ids_on_fact:
            errors.append(f"{where} has no source")
        for source_id in source_ids_on_fact or []:
            if source_id not in source_ids:
                errors.append(f"{where} cites missing source {source_id}")

    def need_confidence(where, confidence):
        if confidence not in CONFIDENCE:
            errors.append(f"{where} has confidence {confidence!r}")

    for person in people:
        pid = person["id"]
        if pid in people_ids:
            errors.append(f"duplicate person {pid}")
        people_ids.add(pid)
        if person.get("living"):
            for key in ("birth", "death", "facts", "stories", "summary"):
                if person.get(key):
                    errors.append(f"living person {pid} has {key}")
            if person.get("portraitImageId"):
                errors.append(f"living person {pid} has a portrait")
            continue
        need_confidence(pid, person.get("confidence"))
        for key in ("birth", "death"):
            block = person.get(key)
            if not block:
                continue
            need_confidence(f"{pid} {key}", block.get("confidence"))
            need_sources(f"{pid} {key}", block.get("sourceIds"))
            for alt in block.get("alternates") or []:
                need_confidence(f"{pid} {key} alternate", alt.get("confidence"))
                need_sources(f"{pid} {key} alternate", alt.get("sourceIds"))
            for image_id in block.get("imageIds") or []:
                if image_id not in image_ids:
                    errors.append(f"{pid} {key} missing image {image_id}")
        for index, fact in enumerate(person.get("facts") or []):
            where = f"{pid} fact {index} {fact.get('label')}"
            need_confidence(where, fact.get("confidence"))
            need_sources(where, fact.get("sourceIds"))
            if not fact.get("value"):
                errors.append(f"{where} has no value")
            for image_id in fact.get("imageIds") or []:
                if image_id not in image_ids:
                    errors.append(f"{where} missing image {image_id}")
        for index, story in enumerate(person.get("stories") or []):
            where = f"{pid} story {index}"
            if not story.get("quote"):
                errors.append(f"{where} has no quote")
            need_sources(where, story.get("sourceIds"))

    elisa = next((person for person in people if person["id"] == "elisa-mariotti"), None)
    if not elisa or "Noni" not in (elisa.get("alsoKnownAs") or []):
        errors.append("elisa-mariotti is missing the family name Noni")
    else:
        cited = any("src-dante-dec6" in (fact.get("sourceIds") or []) for fact in elisa.get("facts") or [])
        if not cited:
            errors.append("Noni needs the December 6, 2026 source on Elisa")

    for image in images:
        path = ROOT / image["file"]
        if not path.exists():
            errors.append(f"missing image file {image['file']}")
        if image.get("kind") == "portrait" and not image.get("personId"):
            errors.append(f"portrait {image['id']} needs personId")
        if image.get("personId") and image["personId"] not in {person["id"] for person in people}:
            errors.append(f"image {image['id']} personId {image['personId']} is not a person")
        if image.get("sourceId") not in source_ids:
            errors.append(f"image {image['id']} missing source")
        for key in ("title", "date", "caption", "alt"):
            if not image.get(key):
                errors.append(f"image {image['id']} missing {key}")

    linked = set()
    for union in unions:
        for pid in union["partners"]:
            linked.add(pid)
            if pid not in people_ids:
                errors.append(f"union {union['id']} missing partner {pid}")
        need_confidence(union["id"], union.get("confidence"))
        need_sources(union["id"], union.get("sourceIds"))
        for child in union["children"]:
            linked.add(child["id"])
            if child["id"] not in people_ids:
                errors.append(f"union {union['id']} missing child {child['id']}")
            need_confidence(f"{union['id']} child {child['id']}", child.get("confidence"))
            need_sources(f"{union['id']} child {child['id']}", child.get("sourceIds"))

    for item in groups.get("unplaced") or []:
        linked.add(item["id"])
        if item["id"] not in people_ids:
            errors.append(f"unplaced missing {item['id']}")

    orphans = people_ids - linked
    if orphans:
        errors.append("people not on the tree or the unplaced list: " + ", ".join(sorted(orphans)))

    for item in timeline:
        if item["kind"] == "family":
            need_confidence(item["id"], item.get("confidence"))
            need_sources(item["id"], item.get("sourceIds"))
        elif item["kind"] != "context":
            errors.append(f"{item['id']} has kind {item['kind']}")
        for image_id in item.get("imageIds") or []:
            if image_id not in image_ids:
                errors.append(f"{item['id']} missing image {image_id}")
        for pid in item.get("personIds") or []:
            if pid not in people_ids:
                errors.append(f"{item['id']} missing person {pid}")

    errors.extend(living_cards_have_no_dates())

    if errors:
        print("\n".join(errors))
        return 1
    print(f"OK: {len(people)} people, {len(unions)} unions, {len(images)} images, {len(timeline)} timeline entries")
    return 0


def living_cards_have_no_dates():
    """The tree card text for a living person must not include a date or a place line."""
    script = r"""
import { readFileSync } from "node:fs";
import { cardPlain } from "./js/cards.js";
const people = JSON.parse(readFileSync("data/people.json", "utf8"));
const bad = [];
for (const person of people) {
  if (!person.living) continue;
  const text = cardPlain(person);
  if (/\b(18|19|20)\d{2}\b/.test(text) || /\b(born|died|street|avenue|place)\b/i.test(text)) {
    bad.push(person.id + ": " + text.replaceAll("\n", " | "));
  }
}
if (bad.length) {
  console.error(bad.join("\n"));
  process.exit(1);
}
console.log("living cards have no dates");
"""
    result = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        cwd=ROOT,
        text=True,
        capture_output=True,
    )
    if result.returncode != 0:
        detail = (result.stdout + result.stderr).strip() or "card text check failed"
        return [detail]
    return []


if __name__ == "__main__":
    sys.exit(main())
