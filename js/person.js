import { loadFamily, pill, sourceList, portraitSlot, scanSoon, figureFor, lifeLines, showError, fillQuoted, podcastQuoteUrl, appendMarkdown } from "./common.js";

const params = new URLSearchParams(location.search);
const id = params.get("id");

Promise.all([
  loadFamily(),
  fetch("data/map.json").then((response) => (response.ok ? response.json() : null)).catch(() => null)
]).then(([data, mapData]) => {
  const person = data.peopleById[id];
  const root = document.querySelector("#person");
  if (!person) {
    root.textContent = "";
    const p = document.createElement("p");
    p.textContent = "That person is not in this book yet.";
    const a = document.createElement("a");
    a.href = "people.html";
    a.textContent = "See everyone.";
    root.append(p, a);
    return;
  }
  document.title = `${person.displayName} · Borgese family`;
  root.appendChild(renderPerson(person, data, mapData));
}).catch(showError);

function renderPerson(person, data, mapData) {
  const wrap = document.createElement("article");
  const top = document.createElement("div");
  top.className = "person-top";
  top.appendChild(portraitSlot(person.living));
  const intro = document.createElement("div");
  const eye = document.createElement("p");
  eye.className = "eyebrow";
  eye.textContent = person.living ? "Living person" : "A person in the family";
  const h = document.createElement("h1");
  h.textContent = person.name || person.displayName;
  const married = (person.marriedNames || [])[0];
  const birth = person.birthName || "";
  if (married && birth && married !== birth) {
    const maiden = birth.trim().split(/\s+/).pop();
    if (maiden) {
      const nee = document.createElement("span");
      nee.className = "nee";
      nee.textContent = ` (née ${maiden})`;
      h.appendChild(nee);
    }
  }
  intro.append(eye, h);
  if (person.alsoKnownAs && person.alsoKnownAs.length) {
    const aka = document.createElement("p");
    aka.className = "quiet";
    aka.textContent = "Also known as " + person.alsoKnownAs.join(", ") + ".";
    intro.appendChild(aka);
  }
  intro.appendChild(pill(person.living ? "living" : person.confidence));
  top.appendChild(intro);
  wrap.appendChild(top);

  if (person.living) {
    const p = document.createElement("p");
    p.className = "lede";
    p.textContent = person.blurb || "Living. Name only.";
    const why = document.createElement("p");
    why.className = "quiet";
    why.textContent = "Birth dates, ages, addresses, and stories stay off this page while someone may be living. Dante can add more later if the family wants that.";
    wrap.append(p, why, familyBlock(person, data, true));
    return wrap;
  }

  if (person.summary) {
    const p = document.createElement("p");
    p.className = "lede";
    appendMarkdown(p, person.summary);
    wrap.appendChild(p);
  }

  const onMap = mapLinks(person, mapData);
  if (onMap) wrap.appendChild(onMap);
  wrap.appendChild(factBlocks(person, data));
  wrap.appendChild(lifeBlock(person, data));
  if (person.stories && person.stories.length) wrap.appendChild(storyBlock(person));
  wrap.appendChild(familyBlock(person, data, false));
  return wrap;
}

function mapLinks(person, mapData) {
  if (!mapData || person.living) return null;
  const places = (mapData.places || []).filter((place) => (place.claims || []).some((claim) => (
    claim.personId === person.id || (claim.also || []).some((item) => item.personId === person.id)
  )));
  if (!places.length) return null;
  const p = document.createElement("p");
  p.className = "map-links";
  p.append("On the map: ");
  places.forEach((place, index) => {
    if (index) p.append(", ");
    const link = document.createElement("a");
    link.href = `map.html#${encodeURIComponent(place.id)}`;
    link.textContent = place.name;
    p.appendChild(link);
  });
  p.append(".");
  return p;
}

function lifeBlock(person, data) {
  const section = document.createElement("section");
  const h = document.createElement("h2");
  h.textContent = "Years";
  section.appendChild(h);
  for (const line of lifeLines(person)) {
    const div = document.createElement("div");
    div.className = "fact";
    const p = document.createElement("p");
    p.textContent = line.text;
    div.appendChild(p);
    if (line.confidence) div.appendChild(pill(line.confidence));
    if (line.block) {
      if (line.block.note) {
        const note = document.createElement("p");
        note.className = "note";
        note.textContent = line.block.note;
        div.appendChild(note);
      }
      if (line.block.alternates) {
        for (const alt of line.block.alternates) {
          const box = document.createElement("div");
          box.className = "conflict";
          const strong = document.createElement("strong");
          strong.textContent = alt.date + ". ";
          box.appendChild(strong);
          box.append(alt.detail || "");
          box.appendChild(document.createElement("div")).appendChild(pill(alt.confidence));
          box.appendChild(sourceList(alt.sourceIds, data));
          div.appendChild(box);
        }
      }
      div.appendChild(sourceList(line.block.sourceIds, data));
    }
    section.appendChild(div);
  }
  return section;
}

function factBlocks(person, data) {
  const section = document.createElement("section");
  const h = document.createElement("h2");
  h.textContent = "How we know";
  section.appendChild(h);
  const facts = person.facts || [];
  const used = new Set();
  const imageIds = [];
  for (const fact of facts) {
    for (const imageId of fact.imageIds || []) {
      if (!imageIds.includes(imageId)) imageIds.push(imageId);
    }
  }
  if (!imageIds.length) {
    section.appendChild(scanSoon("No record photo is attached to this page yet. A scan can be dropped in later."));
  }
  for (const imageId of imageIds) {
    const image = data.imageById[imageId];
    const group = facts.filter((fact) => (fact.imageIds || []).includes(imageId));
    group.forEach((fact) => used.add(fact));
    if (image) section.appendChild(figureFor(image, data));
    const block = document.createElement("div");
    block.className = "fact-block";
    for (const fact of group) block.appendChild(renderFact(fact, data));
    section.appendChild(block);
  }
  const rest = facts.filter((fact) => !used.has(fact));
  if (rest.length) {
    section.appendChild(scanSoon("These facts do not have a scan on this site yet."));
    const block = document.createElement("div");
    for (const fact of rest) block.appendChild(renderFact(fact, data));
    section.appendChild(block);
  }
  return section;
}

function renderFact(fact, data) {
  const div = document.createElement("div");
  div.className = "fact";
  const label = document.createElement("p");
  label.className = "label";
  label.textContent = fact.label;
  const value = document.createElement("p");
  fillQuoted(value, fact.value, fact.quotes);
  div.append(label, value, pill(fact.confidence));
  if (fact.conflict) {
    const flag = document.createElement("p");
    flag.className = "conflict";
    flag.textContent = "The records or the stories do not agree. Both versions are written above. We do not pick a winner.";
    div.appendChild(flag);
  }
  div.appendChild(sourceList(fact.sourceIds, data));
  return div;
}

function storyBlock(person) {
  const section = document.createElement("section");
  const h = document.createElement("h2");
  h.textContent = "In Nana's words";
  const intro = document.createElement("p");
  intro.className = "quiet";
  intro.textContent = "These are family stories. A story can be treasured and still be unproved. Where a line comes from auto-captions, a word may be off.";
  section.append(h, intro);
  for (const story of person.stories) {
    const q = document.createElement("blockquote");
    q.className = "quote";
    const p = document.createElement("p");
    const podcastId = story.quoteSourceId || (story.sourceIds || []).find((id) => podcastQuoteUrl(id, story.at));
    const quotedUrl = podcastQuoteUrl(podcastId, story.at);
    p.append("“");
    if (quotedUrl) {
      const link = document.createElement("a");
      link.href = quotedUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = story.quote;
      p.appendChild(link);
    } else {
      appendMarkdown(p, story.quote);
    }
    p.append("”");
    if (quotedUrl && story.speakerVerified === false) {
      const note = document.createElement("span");
      note.className = "speaker-note";
      note.textContent = " speaker not yet verified";
      p.appendChild(note);
    }
    const foot = document.createElement("footer");
    foot.textContent = story.context + (story.when ? " " + story.when + "." : "");
    q.append(p, foot);
    if (story.captionNote) {
      const note = document.createElement("p");
      note.className = "note";
      note.textContent = story.captionNote;
      q.appendChild(note);
    }
    if (story.url && !quotedUrl) {
      const a = document.createElement("a");
      a.href = story.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Watch this moment.";
      q.appendChild(a);
    }
    section.appendChild(q);
  }
  return section;
}

function familyBlock(person, data, livingPage) {
  const section = document.createElement("section");
  const h = document.createElement("h2");
  h.textContent = "Family";
  section.appendChild(h);
  const list = document.createElement("div");
  list.className = "family-links";
  const parent = data.parentOf[person.id];
  if (parent) {
    for (const id of parent.union.partners) addLink(list, data, "Parent", id, livingPage, parent.link.confidence);
    for (const child of parent.union.children) {
      if (child.id !== person.id) addLink(list, data, "Brother or sister", child.id, livingPage, child.confidence);
    }
  }
  for (const union of data.marriagesOf[person.id] || []) {
    for (const id of union.partners) {
      if (id !== person.id) addLink(list, data, "Spouse", id, livingPage, union.confidence);
    }
    for (const child of union.children) addLink(list, data, "Child", child.id, livingPage, child.confidence);
    if (!livingPage && union.orderNote) {
      const note = document.createElement("p");
      note.className = "note";
      note.textContent = union.orderNote;
      section.appendChild(note);
    }
  }
  if (!list.childElementCount) {
    const p = document.createElement("p");
    p.textContent = "No parent or child link is stored for this person yet.";
    section.appendChild(p);
  }
  section.appendChild(list);
  return section;
}

function addLink(list, data, role, id, livingPage, confidence) {
  const person = data.peopleById[id];
  if (!person) return;
  const a = document.createElement("a");
  a.href = `person.html?id=${encodeURIComponent(id)}`;
  const left = document.createElement("span");
  const who = document.createElement("span");
  who.className = "who";
  who.textContent = role + " · ";
  left.appendChild(who);
  left.append(person.displayName);
  if (!livingPage && !person.living) {
    const years = document.createElement("span");
    years.className = "quiet";
    const born = person.birth ? person.birth.date : "birth not recorded";
    const died = person.death ? person.death.date : "death not recorded";
    years.textContent = ` — ${born}; ${died}`;
    left.appendChild(years);
  }
  a.appendChild(left);
  if (confidence) a.appendChild(pill(confidence));
  list.appendChild(a);
}
