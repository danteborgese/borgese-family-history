# Borgese family history

A private family book: a tree, a fan chart, people, a timeline, and the records we have so far.

Dante approved a shareable GitHub Pages copy, hidden from search. Every page sends `noindex, nofollow`, and `robots.txt` disallows the whole site. There is no sitemap and no analytics. Do not add tracking.

The pages are plain HTML, CSS, and JavaScript. There is no build step and no analytics. To look at the site on your own computer:

```bash
python3 -m http.server 8765
```

Then open http://127.0.0.1:8765/

Opening the HTML files directly will not load the data. A tiny local server is enough.

## What a mark means

- **Confirmed** — a record says it.
- **Likely** — records point to it, and it is not fully proved.
- **Family story** — Nana said it, or a relative's tree says it with no record attached. It is not presented as a fact.

When two records disagree, both stay on the page.

Living people, and anyone who might be living, are names only. The person page hides dates even if a later edit adds them by mistake only when `living` is true and the fields are left out. Do not put birth, death, address, or stories on a living person.

## How to add a person

1. Add an object to `data/people.json`.
   - `id`: short and stable, like `maria-della-costanza`. Do not change an id later. Pages link to it.
   - `displayName`, and `alsoKnownAs` if needed.
   - `living`: `true` if the person is alive or might be. Then stop. Do not add `birth`, `death`, `facts`, or `stories`.
   - If they are not living: `confidence` (`confirmed`, `likely`, `possible`, or `family-story`), a plain `summary`, and `birth` / `death` only when a source gives them. Use `null` when the year is unknown. Do not guess a year. `possible` is for a record that might name the person when the image was not opened, or a reading that is uncertain. It is weaker than `likely`.
   - Each fact needs `label`, `value`, `confidence`, and `sourceIds`. Add `imageIds` when a scan shows that fact. Set `conflict` to true when two versions are both kept.
2. Connect them in `data/unions.json`.
   - A union is a couple, or one parent when the other is unknown.
   - `partners` are ids. `children` are objects with `id`, `confidence`, and `sourceIds`.
   - Put an `orderNote` on the union when the left-to-right order is not a proved birth order.
3. If they do not belong on a branch yet, add them to `unplaced` in `data/groups.json` instead of inventing a parent.
4. Run `python3 tests/check_family_data.py`.

## How to add a source

Add an object to `data/sources.json`:

- `id`, `title`, `covers` (what the source actually talks about, and the date it covers).
- `url` if there is a public link. Use an empty string for Nana's calls.
- `kind`: `record`, `story`, or `history`.

Then put that id in `sourceIds` on every fact that uses it.

## How to add a photo or a scan

1. Put the file in `assets/photos/` (a family picture) or `assets/records/` (a document).
2. Add an object to `data/images.json` with `id`, `file`, `alt`, `title`, `date`, `caption`, and `sourceId`.
   - The caption should name the record, the date it covers, and what it shows.
   - Do not use stock photos or generated pictures.
   - Do not add a photo of a living person unless Dante supplied that photo.
   - A portrait on the family tree uses two extra fields: `"kind": "portrait"` and `"personId"` set to the person's `id` from `data/people.json` (for example `"personId": "paul-borgese"`). The tree looks up that pair and puts the picture on the card. Until a portrait exists, the card shows initials and the words "Photo coming soon." Record scans do not use `personId`, so they stay on the person page next to the facts and do not become the portrait.
3. Put the image id in `imageIds` on the facts it proves, and on a timeline entry if it belongs there.
   - A person with no picture already shows "Photo coming soon." You do not have to build that slot.
   - A fact with no image already shows "Scan coming soon."

Only the record images that came with the research are in the site today. The FamilySearch sidebar was cropped off those screenshots so an unrelated tree suggestion is not shown as part of the record.

## Timeline

Family events and world events both live in `data/timeline.json`.

- `kind: "family"` needs `confidence` and `sourceIds`.
- `kind: "context"` is general history. Keep it to well-known events, in plain words, and do not write it as something that happened to the family.
- If the year is not known, set `undated` to true and say so in the text. Do not invent a year. `approx: true` is for a story Nana placed in an era, such as the Depression, when she did not give a calendar year.

## Map

`map.html` is the places already named on a person page, and the paths between them when the same note names both ends. A pin sits on the town, county, or region. It is not a street. Family stories are hollow and dashed. Do not add a place that is not already in `data/people.json` with a source. Living people stay off the map. After a change to `data/map.json`, run the check below.

## Check

```bash
python3 tests/check_family_data.py
```
