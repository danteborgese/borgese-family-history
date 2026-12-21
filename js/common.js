const LEGACY_PERSON_IDS = {
  "paul-borgese-son": "paul-borgese",
  "thomas-borgese": "thomas-borgese-1929",
  "elisa-mariotti": "elisa-mariotti-1907",
  "giovanni-saracco": "giovanni-saracco-1903",
  "enrico-mariotti": "enrico-mariotti-1878",
  "josephine-farinella": "josephine-farinella-1904",
  "tommaso-borgese": "tommaso-borgese-misilmeri",
  "palmarina-soave": "palmerina-soave",
  "frank-farinella": "francesco-farinella",
  "rose-farrinella": "rosa-leone",
  "giovanni-borgese-misilmeri": "giovanni-borgese-1886",
  "guido-mariotti": "guido-mariotti-1904",
  "raphael-mariotti": "raphael-mariotti-1911"
};

const LEGACY_SOURCE_IDS = {
  "src-draft-1942": "src-1942-draft-paul-borgese",
  "src-petition-1938": "src-1938-paul-borgese-naturalization",
  "src-petition-transcript": "src-1938-paul-borgese-naturalization",
  "src-marriage-1927": "src-1927-paul-josephine-marriage",
  "src-ellis-1921": "src-1921-sofia-paolo-borgese",
  "src-census-1940": "src-1940-census-borgese",
  "src-census-1950": "src-1950-census-borgese",
  "src-ssdi-paul": "src-ssdi-paul-borgese",
  "src-ssdi-paul-sorted": "src-ssdi-paul-borgese",
  "src-numident-tom": "src-numident-thomas-borgese",
  "src-numident-tom-sorted": "src-numident-thomas-borgese",
  "src-marriage-1958": "src-1958-thomas-gloria-marriage-index",
  "src-mbl": "src-mbl-thomas-borgese",
  "src-aps-obit": "src-aps-thomas-borgese-obit",
  "src-chapman": "src-chapman-thomas-borgese",
  "src-findagrave-tom": "src-findagrave-thomas-borgese-2005",
  "src-falmouth-tom-2005": "src-2005-thomas-borgese-obit",
  "src-falmouth-elisa": "src-2010-elisa-saracco-obit",
  "src-falmouth-elisa-2010": "src-2010-elisa-saracco-obit",
  "src-birth-act-1903": "src-1903-giovanni-saracco-birth",
  "src-nana-call": "src-nana-call-2026-12-05",
  "src-nana-chat": "src-nana-chat-2026-12-05",
  "src-nana-video": "src-bwn-ep1-nana",
  "src-elisa-petition-1942": "src-1942-elisa-naturalization",
  "src-john-petition-1937": "src-1937-john-saracco-naturalization-index",
  "src-verdi-1922": "src-1922-verdi-mariotti",
  "src-marriage-1925-saracco": "src-1925-saracco-mariotti-marriage",
  "src-enrico-declaration-1921": "src-1921-enrico-declaration",
  "src-census-1930-enrico": "src-1930-census-enrico-mariotti",
  "src-census-1940-saracco": "src-1940-census-saracco",
  "src-census-1950-saracco": "src-1950-census-saracco",
  "src-ssdi-elisa": "src-ssdi-elisa-saracco",
  "src-elisa-rex-1934": "src-1934-elisa-return-trips",
  "src-elisa-savoia-1934": "src-1934-elisa-return-trips",
  "src-cattolica-1906": "src-cattolica-birth-indexes-1906-1907",
  "src-cattolica-1907": "src-cattolica-birth-indexes-1906-1907",
  "src-podcast-ep2": "src-bwn-ep2-nana",
  "src-podcast-ep3": "src-bwn-ep3-nana",
  "src-podcast-ep4": "src-bwn-ep4-nana",
  "src-podcast-ep5": "src-bwn-ep5-nana",
  "src-podcast-live": "src-bwn-live-nana",
  "src-podcast-holiday": "src-bwn-holiday-nana",
  "src-ship-verdi": "src-giuseppe-verdi-ship-history",
  "src-general-history": "src-general-history-context",
  "src-brother-tree": "src-myheritage-brother-tree",
  "src-andrew-tree": "src-dad-ancestry-tree",
  "src-gio-graves": "src-gio-castelnuovo-graves",
  "src-dante-dec6": "src-dante-noni-name"
};

export function canonicalPersonId(id) {
  return LEGACY_PERSON_IDS[id] || id;
}

export function canonicalSourceId(id) {
  if (LEGACY_SOURCE_IDS[id]) return LEGACY_SOURCE_IDS[id];
  if (id && id.startsWith("src-ancestry-")) return "src-dad-ancestry-tree";
  if (id === "src-enrico-death-1939") return "src-dad-ancestry-tree";
  return id;
}

function maidenSurname(birthName) {
  const parts = String(birthName || "").trim().split(/\s+/);
  return parts.length ? parts[parts.length - 1] : "";
}

function displayName(person) {
  const raw = String(person.name || "");
  const base = raw.replace(/\s*\([^)]*\)\s*$/, "").trim() || raw;
  const married = (person.married_names || [])[0];
  const birth = person.birth_name || "";
  let name = base;
  if (married && birth && married !== birth) {
    const maiden = maidenSurname(birth);
    if (maiden && !name.includes(`née ${maiden}`)) {
      name = `${name} (née ${maiden})`;
    }
  }
  if (person.living) return name;
  const years = raw.match(/\(([^)]*\d{4}[^)]*)\)\s*$/);
  return years ? `${name} (${years[1]})` : name;
}

function lifeBlock(date, place, confidence, sourceIds) {
  if (!date && !place) return null;
  return {
    date: date || "date not recorded",
    place: place || "",
    confidence: confidence || "likely",
    sourceIds: sourceIds || []
  };
}

function adaptPerson(person, stories, photos) {
  const related = (stories || []).filter((story) => (story.people || []).includes(person.id));
  const imageIds = person.living ? [] : (photos || [])
    .filter((photo) => (photo.people || []).includes(person.id))
    .map((photo) => photo.id);
  return {
    id: person.id,
    displayName: displayName(person),
    name: person.name,
    birthName: person.birth_name || "",
    marriedNames: person.married_names || [],
    alsoKnownAs: person.also_known_as || [],
    living: person.living,
    confidence: person.confidence,
    summary: person.living ? "" : (person.summary || ""),
    blurb: person.living ? "Living. Name and family links only." : "",
    birth: person.living ? null : lifeBlock(person.birth_date, person.birth_place, person.confidence, person.sources),
    death: person.living ? null : lifeBlock(person.death_date, person.death_place, person.confidence, person.sources),
    facts: person.living ? [] : [{
      label: "What the notes say",
      value: person.summary || "",
      confidence: person.confidence,
      sourceIds: person.sources || [],
      imageIds
    }],
    stories: person.living ? [] : related.map((story) => ({
      context: story.title,
      quote: story.body,
      sourceIds: story.sources || [],
      confidence: story.confidence
    })),
    parents: person.parents || [],
    spouses: person.spouses || [],
    children: person.children || [],
    sources: person.sources || [],
    places: person.places || []
  };
}

function adaptSource(source) {
  const kind = source.type === "podcast" ? "podcast"
    : source.type === "interview" || source.type === "family-tree" || source.type === "facebook" ? "story"
    : "record";
  return {
    id: source.id,
    title: source.title,
    url: source.url || "",
    covers: source.summary || source.date_covered || "",
    kind,
    type: source.type,
    confidence: source.confidence,
    people: source.people || [],
    date_covered: source.date_covered
  };
}

function adaptPhoto(photo) {
  return {
    id: photo.id,
    file: photo.file,
    alt: photo.caption || photo.id,
    title: photo.caption || photo.id,
    date: photo.date_approx || "",
    caption: photo.caption || "",
    sourceId: (photo.sources || [])[0] || "",
    people: photo.people || [],
    confidence: photo.confidence
  };
}

function buildUnions(people) {
  const byId = Object.fromEntries(people.map((person) => [person.id, person]));
  const unions = [];
  const seen = new Set();
  for (const person of people) {
    const partners = [person.id, ...(person.spouses || [])].filter((id, index, all) => all.indexOf(id) === index);
    const key = partners.slice().sort().join("|") || person.id;
    if ((person.spouses || []).length && seen.has(key)) continue;
    if ((person.spouses || []).length) seen.add(key);
    const children = [];
    const childIds = new Set(person.children || []);
    for (const spouseId of person.spouses || []) {
      for (const childId of (byId[spouseId] && byId[spouseId].children) || []) childIds.add(childId);
    }
    if (!(person.spouses || []).length && !(person.children || []).length) continue;
    for (const childId of childIds) {
      const child = byId[childId];
      if (!child) continue;
      const parents = child.parents || [];
      if (parents.length && !parents.every((id) => partners.includes(id) || !(person.spouses || []).length)) {
        if ((person.spouses || []).length && !parents.some((id) => partners.includes(id))) continue;
      }
      children.push({
        id: childId,
        confidence: child.confidence,
        sourceIds: child.sources || []
      });
    }
    if (!(person.spouses || []).length && !children.length) continue;
    unions.push({
      id: `union-${partners.slice().sort().join("-")}`,
      partners: (person.spouses || []).length ? partners : [person.id],
      children,
      confidence: person.confidence,
      sourceIds: person.sources || []
    });
  }
  const treeUnions = {
    "della-costanza-husband|lucia-cherry": "union-lucia",
    "enrico-mariotti-1878|maria-della-costanza": "union-maria-enrico",
    "angelo-saracco|palmerina-soave": "union-angelo-palmarina",
    "elisa-mariotti-1907|giovanni-saracco-1903": "union-giovanni-elisa",
    "angela-portanova|tommaso-borgese-misilmeri": "union-tommaso-angela",
    "francesco-farinella|rosa-leone": "union-rose",
    "josephine-farinella-1904|paul-borgese-1895": "union-paul-josephine",
    "gloria-borgese|thomas-borgese-1929": "union-tom-gloria",
    "andrew-borgese|jeanne-collins": "union-andrew-jeanne",
    "francesco-saracco": "union-francesco-saracco",
    "filomena-mariotti|fortunato-mariotti": "union-fortunato-filomena"
  };
  for (const union of unions) {
    const key = union.partners.slice().sort().join("|");
    if (treeUnions[key]) union.id = treeUnions[key];
  }
  return unions;
}

function indexFamily(index, timeline, groups) {
  const stories = index.stories || [];
  const photos = index.photos || [];
  const people = (index.people || []).map((person) => adaptPerson(person, stories, photos));
  const unions = buildUnions(index.people || []);
  const sources = (index.sources || []).map(adaptSource);
  const images = (index.photos || []).map(adaptPhoto);
  const peopleById = {};
  for (const person of people) peopleById[person.id] = person;
  for (const [legacy, canonical] of Object.entries(LEGACY_PERSON_IDS)) {
    if (peopleById[canonical]) peopleById[legacy] = peopleById[canonical];
  }
  const sourceById = {};
  for (const source of sources) sourceById[source.id] = source;
  for (const [legacy, canonical] of Object.entries(LEGACY_SOURCE_IDS)) {
    if (sourceById[canonical]) sourceById[legacy] = sourceById[canonical];
  }
  for (const source of sources) {
    if (source.id.startsWith("src-")) sourceById[source.id] = source;
  }
  const imageById = Object.fromEntries(images.map((img) => [img.id, img]));
  const parentOf = {};
  const marriagesOf = {};
  for (const union of unions) {
    for (const child of union.children) parentOf[child.id] = { union, link: child };
    for (const id of union.partners) (marriagesOf[id] ||= []).push(union);
  }
  const remappedTimeline = (timeline || []).map((item) => ({
    ...item,
    personIds: (item.personIds || []).map((id) => (id === "paul-borgese" ? "paul-borgese-1895" : canonicalPersonId(id))),
    sourceIds: (item.sourceIds || []).map(canonicalSourceId)
  }));
  return {
    people,
    unions,
    sources,
    images,
    timeline: remappedTimeline,
    groups: groups || { unplaced: [] },
    stories,
    peopleById,
    sourceById,
    imageById,
    parentOf,
    marriagesOf
  };
}

export async function loadFamily() {
  const [index, timeline, groups] = await Promise.all([
    fetch("data/public-index.json").then((r) => {
      if (!r.ok) throw new Error("Could not load public-index");
      return r.json();
    }),
    fetch("data/timeline.json").then((r) => (r.ok ? r.json() : [])).catch(() => []),
    fetch("data/groups.json").then((r) => (r.ok ? r.json() : { unplaced: [] })).catch(() => ({ unplaced: [] }))
  ]);
  return indexFamily(index, timeline, groups);
}

/** The six Breakfast with Nana episodes. Seconds are caption-cue starts. */
export const PODCAST_VIDEOS = {
  "src-podcast-ep2": "CMMEK5L47no",
  "src-podcast-ep3": "pR397qOv3m0",
  "src-podcast-ep4": "S3F1B7vPMyY",
  "src-podcast-ep5": "-fDU4qgpLS4",
  "src-podcast-live": "7n_GKS4Ty1Y",
  "src-podcast-holiday": "YDgsYOMEG3g"
};

export function podcastQuoteUrl(sourceId, at) {
  const id = PODCAST_VIDEOS[sourceId];
  const seconds = Number(at);
  if (!id || !Number.isFinite(seconds)) return "";
  return `https://youtu.be/${id}?t=${Math.floor(seconds)}`;
}

const MARKDOWN_LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;

function safeHttpUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href;
  } catch {
    return "";
  }
  return "";
}

/** Turn Markdown links such as [Italy stay](https://youtu.be/...) into HTML anchors. */
export function appendMarkdown(parent, text) {
  const source = text || "";
  MARKDOWN_LINK_RE.lastIndex = 0;
  let cursor = 0;
  let match;
  while ((match = MARKDOWN_LINK_RE.exec(source))) {
    if (match.index > cursor) parent.append(document.createTextNode(source.slice(cursor, match.index)));
    const href = safeHttpUrl(match[2]);
    if (href) {
      const link = document.createElement("a");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = match[1];
      parent.appendChild(link);
    } else {
      parent.append(document.createTextNode(match[0]));
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < source.length) parent.append(document.createTextNode(source.slice(cursor)));
}

/** Put quote strings inside text into links. quotes: [{text, at, sourceId}]. Longer phrases win. */
export function fillQuoted(parent, text, quotes) {
  const source = text || "";
  const marks = (quotes || []).filter((item) => item && item.text && podcastQuoteUrl(item.sourceId, item.at));
  if (!marks.length) {
    appendMarkdown(parent, source);
    return;
  }
  const found = [];
  const ranked = marks.slice().sort((a, b) => b.text.length - a.text.length);
  for (const item of ranked) {
    const start = source.indexOf(item.text);
    if (start < 0) continue;
    const end = start + item.text.length;
    if (found.some((hit) => start < hit.end && hit.start < end)) continue;
    found.push({ ...item, start, end });
  }
  found.sort((a, b) => a.start - b.start);
  let cursor = 0;
  for (const hit of found) {
    if (hit.start > cursor) appendMarkdown(parent, source.slice(cursor, hit.start));
    const link = document.createElement("a");
    link.href = podcastQuoteUrl(hit.sourceId, hit.at);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = hit.text;
    parent.appendChild(link);
    let after = hit.end;
    if (source[after] === "\"" || source[after] === "”") after += 1;
    if (after > hit.end) parent.append(document.createTextNode(source.slice(hit.end, after)));
    if (hit.speakerVerified === false) {
      const note = document.createElement("span");
      note.className = "speaker-note";
      note.textContent = " speaker not yet verified";
      parent.appendChild(note);
    }
    cursor = after;
  }
  if (cursor < source.length) appendMarkdown(parent, source.slice(cursor));
}

export function pill(confidence) {
  const labels = {
    confirmed: "Confirmed",
    likely: "Likely",
    possible: "Possible",
    "family-story": "Family story",
    history: "History",
    living: "Living",
    podcast: "Oral history (podcast)"
  };
  const tips = {
    confirmed: "A record says this.",
    likely: "Records point to this. It is not fully proved.",
    possible: "A record might name this person. The image was not opened, or the reading is uncertain. Weaker than Likely.",
    "family-story": "Told by Nana or written in a relative's tree. Not proved by a record we have opened.",
    history: "Well-known history, to show the times. Not a family fact.",
    living: "This person is living, or may be. We show a name only.",
    podcast: "Nana talking with Dante on YouTube. A family story, not a record, unless a record is cited with it."
  };
  const span = document.createElement("span");
  span.className = `pill pill-${confidence}`;
  span.textContent = labels[confidence] || confidence;
  span.title = tips[confidence] || "";
  return span;
}

export function sourceList(ids, data) {
  const ul = document.createElement("ul");
  ul.className = "sources";
  for (const id of ids || []) {
    const src = data.sourceById[id];
    const li = document.createElement("li");
    if (!src) {
      li.textContent = id;
    } else if (src.url) {
      const a = document.createElement("a");
      a.href = src.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = src.title;
      li.appendChild(a);
      if (src.covers) {
        const span = document.createElement("span");
        span.append(" Covers ");
        appendMarkdown(span, src.covers);
        span.append(".");
        li.appendChild(span);
      }
    } else {
      li.append(src.covers ? `${src.title}. Covers ` : src.title);
      if (src.covers) {
        appendMarkdown(li, src.covers);
        li.append(".");
      }
    }
    ul.appendChild(li);
  }
  return ul;
}

export function silhouette() {
  const wrap = document.createElement("span");
  wrap.className = "sil";
  wrap.setAttribute("aria-hidden", "true");
  wrap.innerHTML = `<svg viewBox="0 0 64 64" width="40" height="40" focusable="false">
    <circle cx="32" cy="24" r="10" fill="#c4b49a"></circle>
    <path d="M14 54c2-12 10-16 18-16s16 4 18 16" fill="#c4b49a"></path>
  </svg>`;
  return wrap;
}

export function portraitSlot(living) {
  const div = document.createElement("div");
  div.className = "portrait empty";
  div.appendChild(silhouette());
  const title = document.createElement("p");
  title.className = "scan-title";
  title.textContent = "Photo coming soon";
  const note = document.createElement("p");
  note.textContent = living
    ? "We do not add a photo of a living person unless Dante supplies one."
    : "A family photo can be added here later. Record scans are below, when we have them.";
  div.appendChild(title);
  div.appendChild(note);
  return div;
}

export function scanSoon(label) {
  const div = document.createElement("div");
  div.className = "scan-soon";
  const title = document.createElement("p");
  title.className = "scan-title";
  title.textContent = "Scan coming soon";
  const note = document.createElement("p");
  note.textContent = label;
  div.appendChild(title);
  div.appendChild(note);
  return div;
}

let lightbox;
export function openLightbox(image) {
  if (!lightbox) lightbox = buildLightbox();
  lightbox.img.src = image.file;
  lightbox.img.alt = image.alt || image.title;
  lightbox.cap.textContent = `${image.title}. ${image.date}. ${image.caption}`;
  const src = image.sourceId;
  lightbox.link.hidden = true;
  if (src && lightbox.data) {
    const record = lightbox.data.sourceById[src];
    if (record && record.url) {
      lightbox.link.hidden = false;
      lightbox.link.href = record.url;
      lightbox.link.textContent = record.title;
    }
  }
  lightbox.scale = 1;
  lightbox.x = 0;
  lightbox.y = 0;
  lightbox.apply();
  lightbox.root.hidden = false;
  lightbox.closeBtn.focus();
  document.body.style.overflow = "hidden";
}

function buildLightbox() {
  const root = document.createElement("div");
  root.className = "lightbox";
  root.hidden = true;
  root.innerHTML = `
    <div class="lightbox-bar">
      <button type="button" data-zoom="in" aria-label="Zoom in">+</button>
      <button type="button" data-zoom="out" aria-label="Zoom out">−</button>
      <button type="button" data-zoom="reset">Fit</button>
      <span class="quiet" style="color:#fffaf3">Pinch or scroll to zoom. Drag to move.</span>
      <button type="button" data-close style="margin-left:auto">Close</button>
    </div>
    <div class="lightbox-stage"></div>
    <div class="lightbox-cap"></div>`;
  document.body.appendChild(root);
  const stage = root.querySelector(".lightbox-stage");
  const img = document.createElement("img");
  img.alt = "";
  img.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
  stage.appendChild(img);
  const cap = root.querySelector(".lightbox-cap");
  const link = document.createElement("a");
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.style.color = "#fffaf3";
  cap.appendChild(document.createElement("br"));
  cap.appendChild(link);
  const state = {
    root, img, cap, link, stage,
    scale: 1, x: 0, y: 0, data: null,
    closeBtn: root.querySelector("[data-close]"),
    apply() {
      img.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;
    }
  };
  root.querySelector("[data-close]").addEventListener("click", () => closeLightbox(state));
  root.addEventListener("click", (event) => {
    if (event.target === root) closeLightbox(state);
  });
  root.querySelector('[data-zoom="in"]').addEventListener("click", () => { state.scale = Math.min(8, state.scale * 1.25); state.apply(); });
  root.querySelector('[data-zoom="out"]').addEventListener("click", () => { state.scale = Math.max(0.4, state.scale / 1.25); state.apply(); });
  root.querySelector('[data-zoom="reset"]').addEventListener("click", () => { state.scale = 1; state.x = 0; state.y = 0; state.apply(); });
  stage.addEventListener("wheel", (event) => {
    event.preventDefault();
    const factor = event.deltaY < 0 ? 1.12 : 0.89;
    state.scale = Math.min(8, Math.max(0.4, state.scale * factor));
    state.apply();
  }, { passive: false });
  const pointers = new Map();
  let lastDist = 0;
  let drag = null;
  stage.addEventListener("pointerdown", (event) => {
    stage.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) drag = { x: event.clientX - state.x, y: event.clientY - state.y };
  });
  stage.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const pts = [...pointers.values()];
    if (pts.length >= 2) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastDist) {
        state.scale = Math.min(8, Math.max(0.4, state.scale * (dist / lastDist)));
        state.apply();
      }
      lastDist = dist;
      drag = null;
    } else if (drag) {
      state.x = event.clientX - drag.x;
      state.y = event.clientY - drag.y;
      state.apply();
    }
  });
  const end = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) lastDist = 0;
    if (pointers.size === 0) drag = null;
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !root.hidden) closeLightbox(state);
  });
  return state;
}

function closeLightbox(state) {
  state.root.hidden = true;
  document.body.style.overflow = "";
}

export function setLightboxData(data) {
  if (!lightbox) lightbox = buildLightbox();
  lightbox.data = data;
}

export function figureFor(image, data) {
  setLightboxData(data);
  const fig = document.createElement("figure");
  fig.className = "record";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "zoom-hit";
  btn.setAttribute("aria-label", `Enlarge ${image.title}`);
  const img = document.createElement("img");
  img.src = image.file;
  img.alt = image.alt || image.title;
  const hint = document.createElement("span");
  hint.className = "zoom-hint";
  hint.textContent = "Tap to enlarge";
  btn.append(img, hint);
  btn.addEventListener("click", () => openLightbox(image));
  const cap = document.createElement("figcaption");
  const strong = document.createElement("strong");
  strong.textContent = `${image.title} (${image.date}). `;
  cap.appendChild(strong);
  cap.append(image.caption);
  const src = data.sourceById[image.sourceId];
  if (src && src.url) {
    cap.appendChild(document.createTextNode(" "));
    const a = document.createElement("a");
    a.href = src.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = "Open the source.";
    cap.appendChild(a);
  }
  fig.append(btn, cap);
  return fig;
}

export function lifeLines(person) {
  if (person.living) return [];
  const lines = [];
  if (person.birth) lines.push(lifeLine("Born", person.birth));
  else lines.push({ text: "Birth not in our notes.", confidence: null });
  if (person.death) lines.push(lifeLine("Died", person.death));
  else lines.push({ text: "Death not in our notes.", confidence: null });
  return lines;
}

function lifeLine(word, block) {
  const place = block.place ? `, ${block.place}` : "";
  let text = `${word}: ${block.date}${place}`;
  if (block.alternates && block.alternates.length) {
    const ors = block.alternates.map((alt) => alt.date).join("; or ");
    text += `. Also recorded: ${ors}`;
  }
  return { text, confidence: block.confidence, block };
}

export function renderCard(person) {
  const a = document.createElement("a");
  a.className = "tcard" + (person.living ? " is-living" : "");
  a.href = `person.html?id=${encodeURIComponent(person.id)}`;
  a.appendChild(silhouette());
  const name = document.createElement("strong");
  name.className = "name";
  name.textContent = person.displayName;
  a.appendChild(name);
  a.appendChild(pill(person.living ? "living" : person.confidence));
  if (person.living) {
    const meta = document.createElement("span");
    meta.className = "meta";
    meta.textContent = "Living — name only";
    a.appendChild(meta);
  } else {
    for (const line of lifeLines(person)) {
      const meta = document.createElement("span");
      meta.className = "meta";
      meta.textContent = line.text;
      a.appendChild(meta);
    }
  }
  return a;
}

export function mountPanzoom(viewport) {
  const content = viewport.querySelector(".pan-content");
  const state = { scale: 1, x: 16, y: 16 };
  const pointers = new Map();
  let lastDist = 0;
  let drag = null;
  function apply() {
    content.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;
  }
  function zoomAt(factor, cx, cy) {
    const next = Math.min(2.6, Math.max(0.35, state.scale * factor));
    const rect = viewport.getBoundingClientRect();
    const ox = cx - rect.left;
    const oy = cy - rect.top;
    state.x = ox - ((ox - state.x) * next) / state.scale;
    state.y = oy - ((oy - state.y) * next) / state.scale;
    state.scale = next;
    apply();
  }
  viewport.addEventListener("wheel", (event) => {
    event.preventDefault();
    zoomAt(event.deltaY < 0 ? 1.08 : 0.92, event.clientX, event.clientY);
  }, { passive: false });
  viewport.addEventListener("pointerdown", (event) => {
    if (event.target.closest("a, button")) return;
    viewport.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    drag = { x: event.clientX - state.x, y: event.clientY - state.y, id: event.pointerId };
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const pts = [...pointers.values()];
    if (pts.length >= 2) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastDist) zoomAt(dist / lastDist, (pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
      lastDist = dist;
    } else if (drag && drag.id === event.pointerId) {
      state.x = event.clientX - drag.x;
      state.y = event.clientY - drag.y;
      apply();
    }
  });
  const end = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) lastDist = 0;
    if (drag && drag.id === event.pointerId) drag = null;
  };
  viewport.addEventListener("pointerup", end);
  viewport.addEventListener("pointercancel", end);
  apply();
  return {
    apply,
    zoomBy(factor) {
      const rect = viewport.getBoundingClientRect();
      zoomAt(factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
    },
    centerOn(box) {
      const rect = viewport.getBoundingClientRect();
      state.x = rect.width / 2 - (box.x + box.w / 2) * state.scale;
      state.y = 28 - box.y * state.scale;
      apply();
    },
    fit(width, height) {
      const rect = viewport.getBoundingClientRect();
      const sx = (rect.width - 24) / width;
      const sy = (rect.height - 24) / height;
      state.scale = Math.min(1, sx, sy);
      const usedW = width * state.scale;
      const usedH = height * state.scale;
      state.x = Math.max(12, (rect.width - usedW) / 2);
      state.y = Math.max(12, (rect.height - usedH) / 2);
      apply();
    },
    fitToContent(padding = 16) {
      const content = viewport.querySelector(".pan-content");
      state.scale = 1;
      state.x = 0;
      state.y = 0;
      apply();
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      const add = (x, y) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      };
      const addBox = (x, y, w, h) => {
        add(x, y);
        add(x + w, y + h);
      };
      for (const el of content.querySelectorAll(".node, .chart-plus")) {
        addBox(el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight);
      }
      const svg = content.querySelector("svg");
      if (svg) {
        for (const el of svg.querySelectorAll("path, text, line, polyline, rect, circle")) {
          if (typeof el.getBBox !== "function") continue;
          const box = el.getBBox();
          addBox(box.x, box.y, box.width, box.height);
        }
      }
      if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
      const availW = Math.max(1, viewport.clientWidth - padding * 2);
      const availH = Math.max(1, viewport.clientHeight - padding * 2);
      const contentW = Math.max(1, maxX - minX);
      const contentH = Math.max(1, maxY - minY);
      const scale = Math.min(availW / contentW, availH / contentH);
      state.scale = scale;
      state.x = (viewport.clientWidth - contentW * scale) / 2 - minX * scale;
      state.y = (viewport.clientHeight - contentH * scale) / 2 - minY * scale;
      apply();
      return { scale, contentW, contentH, minX, minY, maxX, maxY };
    },
    focusPoint(px, py, scale, viewY) {
      const rect = viewport.getBoundingClientRect();
      state.scale = scale;
      state.x = rect.width / 2 - px * scale;
      state.y = viewY - py * scale;
      apply();
    },
    readable() {
      state.scale = 1;
      apply();
    }
  };
}

export function parentsOf(data, id) {
  const entry = data.parentOf[id];
  if (!entry) return [null, null];
  const ids = entry.union.partners.slice(0, 2);
  while (ids.length < 2) ids.push(null);
  return ids;
}

export function showError(err) {
  const main = document.querySelector("main");
  const p = document.createElement("p");
  p.className = "callout";
  p.textContent = "The family pages did not load. If you opened the file directly, start a small web server in this folder and try again. " + err.message;
  main.prepend(p);
}
