# Photo metadata

Each photograph or record scan that belongs in the encyclopedia gets a companion Markdown file in this folder.

## Schema

```yaml
---
id: img-example
file: assets/records/example.jpg
people:
  - paul-borgese-1895
sources:
  - src-1942-draft-paul-borgese
date_approx: 1942
caption: Short caption that names the record and what it shows.
confidence: confirmed
---
```

Rules:

- `id` matches the filename
- `file` is a path that already exists in the repository
- `people` and `sources` must resolve to real ids
- `confidence` is `confirmed`, `likely`, or `family-story`
- Do not name a living person in a caption unless a source already names them, and never add a living person's birth date, age, address, or contact details
- Do not add a photograph of a living person unless the family supplied that photograph
- Cemetery stones are not family portraits unless a record ties them to the family

## Photos already mapped

The companion files in this folder map the record scans, ship and place photographs, and a sample of the Castelnuovo Belbo cemetery photographs already in the repository. The live gallery still reads `data/images.json`. When a new photograph is added, put the file in `assets/`, add a companion file here, and run `python3 scripts/validate-and-build.py`.
