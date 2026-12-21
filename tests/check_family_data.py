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
    errors.extend(tree_layout_has_no_overlaps())
    errors.extend(check_map(people))

    if errors:
        print("\n".join(errors))
        return 1
    print(f"OK: {len(people)} people, {len(unions)} unions, {len(images)} images, {len(timeline)} timeline entries")
    return 0


def check_map(people):
    """Every pin and path must cite a fact already on a person page."""
    import re

    path = DATA / "map.json"
    if not path.exists():
        return ["data/map.json is missing"]
    try:
        maps = json.loads(path.read_text())
    except json.JSONDecodeError as exc:
        return [f"map.json is not valid JSON: {exc}"]

    errors = []
    people_by_id = {person["id"]: person for person in people}
    living = {person["id"] for person in people if person.get("living")}
    blob = json.dumps(maps)
    for person_id in living:
        if person_id in blob:
            errors.append(f"map names living person {person_id}")

    whole = blob.lower()
    for phrase in [
        "second avenue", "wright street", "astoria avenue", "74th", "25-38",
        "long branch", "woodbury", "bronx",
    ]:
        if phrase in whole:
            errors.append(f"map.json contains {phrase}")

    shown = []
    for place in maps.get("places") or []:
        shown.append(place.get("name") or "")
        shown.append(place.get("region") or "")
        for claim in place.get("claims") or []:
            shown.append(claim.get("blurb") or "")
    for route in maps.get("routes") or []:
        shown.append(route.get("joinNote") or "")
    shown_text = " ".join(shown).lower()
    for word in ["gloria", "jeanne", "dante", "rosalia", "mimmo", "lucci", "fran", "andrew", "florida", "buffalo", "antignano", "newark", "canada", "piazzola", "falmouth", "persia", "chicago"]:
        if re.search(rf"\b{word}\b", shown_text):
            errors.append(f"map place or path contains {word}")
    if "ellis island" in shown_text:
        errors.append("map place or path contains ellis island")

    generations = {
        5: {"lucia-cherry", "della-costanza-husband"},
        4: {"tommaso-borgese", "angela-portanova", "rose-farrinella", "angelo-saracco", "palmarina-soave", "enrico-mariotti", "maria-della-costanza"},
        3: {
            "paul-borgese", "josephine-farinella", "giovanni-saracco", "elisa-mariotti",
            "giovanni-borgese-misilmeri", "paul-sibling-unknown", "pierino-saracco",
            "saracco-sister-oldest", "pasqualina-saracco", "dina-saracco", "guido-mariotti",
            "tersilla-mariotti", "raphael-mariotti", "tessie-1930", "ralph-1930",
            "versilia-1922", "rafaela-1922", "francis-farinella", "nympha-farinella",
            "mary-farinella", "florence-farinella", "anthony-farinella",
            "farinella-brother-1", "farinella-brother-2",
        },
        2: {"thomas-borgese", "gloria-borgese"},
    }
    generation_of = {person_id: gen for gen, ids in generations.items() for person_id in ids}
    patterns = {
        "misilmeri": r"misilmeri|miselmeri",
        "palermo": r"\bpalermo\b",
        "naples": r"\bnaples\b",
        "castelnuovo-belbo": r"castelnuovo belbo|castelimaro belbo",
        "turin": r"\bturin\b|\btorino\b",
        "pesaro": r"pesaro|pasaro",
        "cattolica": r"cattolica|catolica",
        "pescara": r"\bpescara\b",
        "genoa": r"\bgenoa\b",
        "buenos-aires": r"buenos aires",
        "new-york": r"new york",
        "manhattan": r"\bmanhattan\b",
        "long-island-city": r"long island city",
        "astoria": r"\bastoria\b",
        "jackson-heights": r"jackson heights",
        "forest-hills": r"forest hills",
        "queens": r"queens(?!\s+village)",
        "queens-village": r"queens village",
        "howard-beach": r"howard beach",
        "hackensack": r"\bhackensack\b",
        "woods-hole": r"woods hole",
        "barnstable-county": r"barnstable",
        "adirondacks": r"adirondacks",
        "montreal": r"\bmontreal\b",
        "greenwich": r"\bgreenwich\b",
        "flushing": r"\bflushing\b",
        "pinelawn": r"\bpinelawn\b",
    }
    expect = {
        "misilmeri": (38.0352205, 13.4514041),
        "palermo": (38.1112268, 13.3524434),
        "naples": (40.8358846, 14.2487679),
        "castelnuovo-belbo": (44.8015336, 8.4121874),
        "turin": (45.0677551, 7.6824892),
        "pesaro": (43.9098114, 12.9131228),
        "cattolica": (43.9639933, 12.7441515),
        "pescara": (42.4696130, 14.2059269),
        "genoa": (44.4072600, 8.9338624),
        "buenos-aires": (-34.6095579, -58.3887904),
        "new-york": (40.7127281, -74.0060152),
        "manhattan": (40.7579554, -73.9855319),
        "long-island-city": (40.7455316, -73.9484995),
        "astoria": (40.7720145, -73.9302673),
        "jackson-heights": (40.7556561, -73.8857755),
        "forest-hills": (40.7214147, -73.8438267),
        "queens": (40.7135078, -73.8283132),
        "queens-village": (40.7267692, -73.7415208),
        "howard-beach": (40.6578815, -73.8362459),
        "hackensack": (40.8870781, -74.0410667),
        "woods-hole": (41.5238752, -70.6694015),
        "barnstable-county": (41.7016936, -70.3036163),
        "adirondacks": (43.9580650, -74.3207654),
        "montreal": (45.50884, -73.554),
        "greenwich": (41.0262, -73.6282),
        "flushing": (40.7654, -73.8318),
        "pinelawn": (40.7456, -73.3912),
    }
    word_re = re.compile(r"[A-Za-z0-9][A-Za-z0-9'’-]*")

    def words(text):
        found = set()
        for raw in word_re.findall(text or ""):
            if len(raw) < 3:
                continue
            token = raw.lower().replace("’", "'")
            found.add(token)
            if token.endswith("'s"):
                found.add(token[:-2])
        return found

    def name_words(person):
        blob = " ".join([person.get("displayName") or "", *(person.get("alsoKnownAs") or [])])
        return words(blob)

    def cited(person, claim):
        part = claim.get("part")
        if part == "birth":
            block = person.get("birth") or None
            if not block:
                return None, ""
            text = " ".join(str(block.get(key) or "") for key in ("date", "place", "note"))
            return block, text
        if part == "birth-alternate":
            alts = ((person.get("birth") or {}).get("alternates") or [])
            index = claim.get("index")
            if not isinstance(index, int) or index < 0 or index >= len(alts):
                return None, ""
            block = alts[index]
            text = " ".join(str(block.get(key) or "") for key in ("date", "detail"))
            return block, text
        if part == "death":
            block = person.get("death") or None
            if not block:
                return None, ""
            text = " ".join(str(block.get(key) or "") for key in ("date", "place", "note"))
            return block, text
        if part == "fact":
            matches = [fact for fact in person.get("facts") or [] if fact.get("label") == claim.get("label")]
            if len(matches) != 1:
                return None, ""
            return matches[0], matches[0].get("value") or ""
        return None, ""

    places = maps.get("places") or []
    seen_ids = set()
    place_by_id = {}
    if len(places) != len(expect):
        errors.append(f"map has {len(places)} places; the check expects {len(expect)}")
    for place in places:
        pid = place.get("id")
        place_by_id[pid] = place
        if pid in seen_ids:
            errors.append(f"duplicate map place {pid}")
        seen_ids.add(pid)
        if pid not in patterns or pid not in expect:
            errors.append(f"map place {pid} is not in the checker allow-list")
            continue
        if not re.search(patterns[pid], place.get("name") or "", re.I):
            errors.append(f"{pid} name {place.get('name')!r} does not match its place")
        lat, lng = expect[pid]
        if abs(place.get("lat", 999) - lat) > 0.02 or abs(place.get("lng", 999) - lng) > 0.02:
            errors.append(f"{pid} coordinates are not the town center")
        group = place.get("group")
        if group == "italy" and not (36 < place["lat"] < 48 and 6 < place["lng"] < 19):
            errors.append(f"{pid} is not in Italy")
        elif group == "united-states" and not (24 < place["lat"] < 50 and -85 < place["lng"] < -66):
            errors.append(f"{pid} is not in the eastern United States")
        elif group == "canada" and not (45 < place["lat"] < 46 and -75 < place["lng"] < -73):
            errors.append(f"{pid} is not in Montreal")
        elif group == "argentina" and not (place["lat"] < 0 and place["lng"] < -50):
            errors.append(f"{pid} is not in Argentina")
        elif group not in {"italy", "united-states", "argentina", "canada"}:
            errors.append(f"{pid} has group {group!r}")
        if place.get("role") not in {"lived", "port", "mailing", "region", "visit"}:
            errors.append(f"{pid} has role {place.get('role')!r}")
        region_words = words(place.get("region") or "")
        claim_text = []
        keys = set()
        if not place.get("claims"):
            errors.append(f"{pid} has no claims")
        for claim in place.get("claims") or []:
            person = people_by_id.get(claim.get("personId"))
            where = f"{pid} {claim.get('personId')} {claim.get('label') or claim.get('part')}"
            if not person:
                errors.append(f"{where} is not a person")
                continue
            if person.get("living"):
                errors.append(f"{where} is living")
            if claim.get("generation") != generation_of.get(person["id"]):
                errors.append(f"{where} generation {claim.get('generation')} does not match the tree")
            block, text = cited(person, claim)
            if block is None:
                errors.append(f"{where} does not match a fact on the page")
                continue
            claim_text.append(text)
            if claim.get("confidence") != block.get("confidence"):
                errors.append(f"{where} confidence {claim.get('confidence')} != {block.get('confidence')}")
            if claim.get("sourceIds") != block.get("sourceIds"):
                errors.append(f"{where} sources do not match the page")
            if bool(claim.get("conflict")) != bool(block.get("conflict")):
                errors.append(f"{where} conflict flag does not match the page")
            if not re.search(patterns[pid], claim.get("blurb") or "", re.I):
                errors.append(f"{where} blurb does not name the place")
            if not re.search(patterns[pid], text or "", re.I):
                errors.append(f"{where} cited text does not name the place")
            missing = words(claim.get("blurb")) - words(text)
            if missing:
                errors.append(f"{where} blurb adds words: {', '.join(sorted(missing))}")
            key = (claim.get("personId"), claim.get("part"), claim.get("label"), claim.get("index"))
            if key in keys:
                errors.append(f"{where} is duplicated on this pin")
            keys.add(key)
            for extra in claim.get("also") or []:
                other = people_by_id.get(extra.get("personId"))
                if not other:
                    errors.append(f"{where} also names missing {extra.get('personId')}")
                    continue
                if other.get("living"):
                    errors.append(f"{where} also names living {other['id']}")
                if extra.get("generation") != generation_of.get(other["id"]):
                    errors.append(f"{where} also {other['id']} has the wrong generation")
                if not (name_words(other) & words(text)):
                    errors.append(f"{where} also {other['id']} is not named in that fact")
        if region_words - words(" ".join(claim_text)):
            missing = region_words - words(" ".join(claim_text))
            errors.append(f"{pid} region adds words: {', '.join(sorted(missing))}")

    for route in maps.get("routes") or []:
        where = f"route {route.get('id')}"
        stops = route.get("stops") or []
        if len(stops) < 2:
            errors.append(f"{where} needs two places")
        if route.get("role") not in {"sailed", "visit", "trip"}:
            errors.append(f"{where} has role {route.get('role')!r}")
        texts = []
        confidences = set()
        for ref in route.get("refs") or []:
            place = place_by_id.get(ref.get("placeId"))
            if not place:
                errors.append(f"{where} cites missing place {ref.get('placeId')}")
                continue
            found = [
                claim for claim in place.get("claims") or []
                if claim.get("personId") == ref.get("personId")
                and claim.get("part") == ref.get("part")
                and claim.get("label") == ref.get("label")
            ]
            if len(found) != 1:
                errors.append(f"{where} ref {ref.get('label')} on {ref.get('placeId')} matched {len(found)}")
                continue
            person = people_by_id.get(ref.get("personId"))
            _block, text = cited(person, found[0]) if person else (None, "")
            texts.append(text)
            confidences.add(found[0].get("confidence"))
        if confidences != {route.get("confidence")}:
            errors.append(f"{where} confidence {route.get('confidence')} does not match {confidences}")
        joined = " ".join(texts)
        for stop in stops:
            if stop not in patterns:
                errors.append(f"{where} stops at unknown {stop}")
                continue
            if not re.search(patterns[stop], joined, re.I):
                errors.append(f"{where} notes do not name {stop}")
        if route.get("role") == "trip" and not route.get("joinNote"):
            errors.append(f"{where} needs joinNote")
        if route.get("joinNote"):
            missing = words(route["joinNote"]) - words(joined)
            if missing:
                errors.append(f"{where} joinNote adds words: {', '.join(sorted(missing))}")

    for item in maps.get("omitted") or []:
        if item.get("lat") or item.get("lng") or not item.get("title") or not item.get("text"):
            errors.append(f"omitted item {item.get('title')!r} is incomplete")

    js = (ROOT / "js" / "map.js").read_text()
    if "tile.openstreetmap.org" not in js or "dashArray" not in js or "family-story" not in js:
        errors.append("map.js must use OpenStreetMap tiles and dash family-story marks")
    if re.search(r"api[_ ]?key", js, re.I):
        errors.append("map.js must not use an API key")
    for rel in ("vendor/leaflet/dist/leaflet.js", "vendor/leaflet/dist/leaflet.css", "map.html"):
        if not (ROOT / rel).exists():
            errors.append(f"missing {rel}")
    for html in ROOT.glob("*.html"):
        text = html.read_text()
        if 'href="map.html"' not in text:
            errors.append(f"{html.name} does not link to the map")
        if "noindex" not in text:
            errors.append(f"{html.name} is missing noindex")
    return errors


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


def tree_layout_has_no_overlaps():
    """Collapsed and open sibling layouts must not stack two cards."""
    script = r"""
import { readFileSync } from "node:fs";
import { buildTree } from "./js/tree.js";
import { treeDateLine } from "./js/cards.js";
const unions = JSON.parse(readFileSync("data/unions.json", "utf8"));
const people = JSON.parse(readFileSync("data/people.json", "utf8"));
const idMap = {
  "paul-borgese": "paul-borgese-1895",
  "josephine-farinella": "josephine-farinella-1904",
  "tommaso-borgese": "tommaso-borgese-misilmeri",
  "frank-farinella": "francesco-farinella",
  "rose-farrinella": "rosa-leone",
  "giovanni-saracco": "giovanni-saracco-1903",
  "elisa-mariotti": "elisa-mariotti-1907",
  "palmarina-soave": "palmerina-soave",
  "enrico-mariotti": "enrico-mariotti-1878",
  "thomas-borgese": "thomas-borgese-1929",
  "paul-borgese-son": "paul-borgese"
};
const mapId = (id) => idMap[id] || id;
for (const union of unions) {
  union.partners = union.partners.map(mapId);
  for (const child of union.children) child.id = mapId(child.id);
}
const marriagesOf = {};
for (const union of unions) {
  for (const id of union.partners) (marriagesOf[id] ||= []).push(union);
}
const data = { unions, marriagesOf };
for (const expanded of [false, true]) {
  buildTree(data, expanded);
}
const bad = [];
for (const person of people) {
  if (person.living) continue;
  for (const [block, prefix] of [[person.birth, "b."], [person.death, "d."]]) {
    const line = treeDateLine(block, prefix);
    if (/not named|nana could|could not recall/i.test(line)) bad.push(person.id + " " + line);
    if (line.length > 42) bad.push(person.id + " long card line: " + line);
  }
}
if (bad.length) {
  console.error(bad.join("\n"));
  process.exit(1);
}
console.log("tree cards do not overlap");
"""
    result = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        cwd=ROOT,
        text=True,
        capture_output=True,
    )
    if result.returncode != 0:
        detail = (result.stdout + result.stderr).strip() or "tree layout check failed"
        return [detail]
    return []


if __name__ == "__main__":
    sys.exit(main())
