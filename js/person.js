import { appendMarkdown, openLightbox, setLightboxData } from "./common.js";
import {
  branchLabel,
  branchOf,
  encyclopediaName,
  familyOf,
  formatDate,
  photosFor,
  pillEl,
  shortName,
  sourcesFor,
  storiesFor,
  verbatimFrom
} from "./archive.js";

const params = new URLSearchParams(location.search);
const id = params.get("id");

Promise.all([
  fetch("data/public-index.json").then((r) => {
    if (!r.ok) throw new Error("Could not load public-index");
    return r.json();
  })
]).then(([index]) => {
  const peopleById = Object.fromEntries((index.people || []).map((person) => [person.id, person]));
  const person = peopleById[id];
  const root = document.querySelector("#person");
  if (!person) {
    root.textContent = "";
    const p = document.createElement("p");
    p.textContent = "That person is not in this archive yet.";
    const a = document.createElement("a");
    a.href = "people.html";
    a.textContent = "See everyone.";
    root.append(p, a);
    return;
  }
  document.title = `${encyclopediaName(person)} · Borgese Family Archive`;
  root.appendChild(renderPerson(person, index, peopleById));
}).catch((err) => {
  const main = document.querySelector("main");
  const p = document.createElement("p");
  p.className = "callout";
  p.textContent = "The family pages did not load. Start a small web server in this folder and try again. " + err.message;
  main?.prepend(p);
});

function renderPerson(person, index, peopleById) {
  const wrap = document.createElement("div");
  wrap.className = "person-layout";
  const main = document.createElement("div");
  const side = document.createElement("aside");

  const crumb = document.createElement("p");
  crumb.className = "breadcrumb";
  crumb.innerHTML = `<a href="index.html">Archive</a> / <a href="people.html">People</a> / ${branchLabel(branchOf(person))}`;
  const head = document.createElement("div");
  head.className = "person-head";
  const titles = document.createElement("div");
  const h1 = document.createElement("h1");
  h1.textContent = encyclopediaName(person);
  titles.appendChild(h1);
  if ((person.also_known_as || []).length) {
    const aka = document.createElement("p");
    aka.className = "quiet";
    aka.textContent = "Also known as " + person.also_known_as.join(", ") + ".";
    titles.appendChild(aka);
  }
  if (person.living) {
    const lede = document.createElement("p");
    lede.className = "lede";
    lede.textContent = "Living relative. This page shows a name and family links only.";
    titles.appendChild(lede);
  } else if (person.summary) {
    const lede = document.createElement("p");
    lede.className = "lede";
    appendMarkdown(lede, person.summary);
    titles.appendChild(lede);
  }
  head.append(titles, pillEl(person.living ? "living" : person.confidence));
  main.append(crumb, head);

  if (!person.living) {
    main.appendChild(sourceCards(person, index));
    main.appendChild(storyCards(person, index));
    main.appendChild(mediaGallery(person, index));
  }

  side.appendChild(vitalCard(person));
  side.appendChild(familyCard(person, peopleById));
  const tree = document.createElement("a");
  tree.className = "btn";
  tree.href = `tree.html?id=${encodeURIComponent(person.id)}`;
  tree.textContent = `View ${shortName(person)} in the family tree`;
  side.appendChild(tree);

  wrap.append(main, side);
  return wrap;
}

function vitalCard(person) {
  const card = document.createElement("section");
  card.className = "vital-card";
  const h = document.createElement("h2");
  h.textContent = person.living ? "Living relative" : "Recorded facts";
  card.appendChild(h);
  if (person.living) {
    const p = document.createElement("p");
    p.className = "quiet";
    p.textContent = "Birth dates, years, ages, addresses, and contact details stay off this public page.";
    card.appendChild(p);
    return card;
  }
  const rows = [
    ["Birth", [formatDate(person.birth_date), person.birth_place].filter(Boolean).join(" · ")],
    ["Death", [formatDate(person.death_date), person.death_place].filter(Boolean).join(" · ")],
    ["Places", (person.places || []).join(", ")]
  ];
  for (const [label, value] of rows) {
    if (!value) continue;
    const row = document.createElement("div");
    row.className = "vital-row";
    const left = document.createElement("span");
    left.textContent = label;
    const right = document.createElement("strong");
    right.textContent = value;
    row.append(left, right);
    card.appendChild(row);
  }
  return card;
}

function familyCard(person, peopleById) {
  const card = document.createElement("section");
  card.className = "family-card";
  const h = document.createElement("h2");
  h.textContent = "Immediate family";
  card.appendChild(h);
  const family = familyOf(person, peopleById);
  const groups = [
    ["Parent", family.parents],
    ["Spouse", family.spouses],
    ["Child", family.children],
    ["Brother or sister", family.siblings]
  ];
  let any = false;
  for (const [role, people] of groups) {
    for (const item of people) {
      any = true;
      const a = document.createElement("a");
      a.className = "family-link";
      a.href = `person.html?id=${encodeURIComponent(item.id)}`;
      const label = document.createElement("span");
      label.className = "role";
      label.textContent = item.living ? `${role} · living, name only` : `${role} · ${item.confidence}`;
      const name = document.createElement("strong");
      name.textContent = encyclopediaName(item);
      a.append(label, name);
      card.appendChild(a);
    }
  }
  if (!any) {
    const p = document.createElement("p");
    p.className = "quiet";
    p.textContent = "No parent, spouse, or child link is stored for this person yet.";
    card.appendChild(p);
  }
  return card;
}

function sourceCards(person, index) {
  const section = document.createElement("section");
  const rank = { obituary: 0, newspaper: 1, gravestone: 2, "civil-record": 3, census: 4, manifest: 5 };
  const sources = sourcesFor(person, index.sources)
    .filter((source) => ["obituary", "newspaper", "gravestone", "civil-record", "census", "manifest"].includes(source.type))
    .sort((a, b) => (rank[a.type] ?? 9) - (rank[b.type] ?? 9));
  if (!sources.length) return section;
  const h = document.createElement("h2");
  h.textContent = "Primary sources";
  section.appendChild(h);
  for (const source of sources) {
    const frame = document.createElement("article");
    frame.className = "archive-frame";
    const top = document.createElement("div");
    top.className = "frame-top";
    const title = document.createElement("h3");
    title.textContent = source.title;
    top.append(title, pillEl(source.confidence));
    frame.appendChild(top);
    const cite = document.createElement("p");
    cite.className = "citation";
    cite.textContent = [source.date_covered, source.type].filter(Boolean).join(" · ");
    frame.appendChild(cite);
    const quote = verbatimFrom(source.summary);
    if (quote) {
      const block = document.createElement("blockquote");
      block.className = "verbatim";
      block.textContent = `“${quote}”`;
      frame.appendChild(block);
    }
    const summary = document.createElement("p");
    appendMarkdown(summary, source.summary || "");
    frame.appendChild(summary);
    if (source.url) {
      const a = document.createElement("a");
      a.className = "btn secondary";
      a.href = source.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Inspect original scan";
      frame.appendChild(a);
    }
    section.appendChild(frame);
  }
  return section;
}

function storyCards(person, index) {
  const section = document.createElement("section");
  const stories = storiesFor(person, index.stories);
  if (!stories.length) return section;
  const h = document.createElement("h2");
  h.textContent = "In Nana's words";
  const intro = document.createElement("p");
  intro.className = "quiet";
  intro.textContent = "Family stories stay labeled as oral history. Markdown links in the notes stay clickable.";
  section.append(h, intro);
  for (const story of stories) {
    const q = document.createElement("blockquote");
    q.className = "quote";
    const p = document.createElement("p");
    appendMarkdown(p, story.body || "");
    const foot = document.createElement("footer");
    foot.append(pillEl(story.confidence), document.createTextNode(" " + story.title));
    q.append(p, foot);
    section.appendChild(q);
  }
  return section;
}

function mediaGallery(person, index) {
  const section = document.createElement("section");
  const photos = photosFor(person, index.photos);
  const h = document.createElement("h2");
  h.textContent = "Gravestone and archival media";
  section.appendChild(h);
  if (!photos.length) {
    const p = document.createElement("p");
    p.className = "quiet";
    p.textContent = "No scan is attached to this person yet.";
    section.appendChild(p);
    return section;
  }
  const grid = document.createElement("div");
  grid.className = "media-grid";
  const lightboxData = {
    sourceById: Object.fromEntries((index.sources || []).map((source) => [source.id, {
      id: source.id,
      title: source.title,
      url: source.url || ""
    }]))
  };
  setLightboxData(lightboxData);
  for (const photo of photos) {
    const card = document.createElement("figure");
    card.className = "media-card";
    if (photo.file) {
      const img = document.createElement("img");
      img.src = photo.file;
      img.alt = photo.caption || photo.id;
      img.addEventListener("click", () => openLightbox({
        file: photo.file,
        alt: photo.caption,
        title: photo.caption,
        date: photo.date_approx || "",
        caption: photo.caption || "",
        sourceId: (photo.sources || [])[0] || ""
      }));
      card.appendChild(img);
    }
    const cap = document.createElement("figcaption");
    const strong = document.createElement("strong");
    strong.textContent = photo.caption || photo.id;
    const meta = document.createElement("p");
    meta.className = "citation";
    meta.textContent = photo.date_approx || "";
    cap.append(strong, meta, pillEl(photo.confidence));
    card.appendChild(cap);
    grid.appendChild(card);
  }
  section.appendChild(grid);
  return section;
}
