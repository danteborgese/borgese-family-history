import { loadFamily, pill, silhouette, showError } from "./common.js";
import { cardModel, portraitFor, initials } from "./cards.js";

const GEN = {
  0: "Dante and Gio's generation",
  1: "Parents",
  2: "Grandparents",
  3: "Great-grandparents",
  4: "Great-great-grandparents",
  5: "Great-great-great-grandparents"
};

loadFamily().then((data) => {
  const root = document.querySelector("#tree-root");
  root.append(
    sideSection(data, "borgese", "Borgese side", "Tom's parents, and their parents. Nana said this side was Sicilian.", borgeseBlocks()),
    sideSection(data, "nana", "Nana's side", "Gloria's parents, and their parents. Saracco, Mariotti, and Soave. Nana said this side was northern Italy.", nanaBlocks()),
    meetSection(data)
  );
  const list = document.querySelector("#tree-list");
  list.append(textList(data));
}).catch(showError);

function borgeseBlocks() {
  return [
    {
      generation: 4,
      couples: [
        { unionId: "union-tommaso-angela", directChild: "paul-borgese", hint: "Their son Paul is in the next row, with Josephine." },
        { unionId: "union-rose", directChild: "josephine-farinella", hint: "Their daughter Josephine is in the next row, with Paul." }
      ]
    },
    {
      generation: 3,
      couples: [
        { unionId: "union-paul-josephine", directChild: "thomas-borgese", hint: "Their son Tom is with Gloria, under Where they meet." }
      ]
    }
  ];
}

function nanaBlocks() {
  return [
    {
      generation: 5,
      couples: [
        { unionId: "union-lucia", directChild: "maria-della-costanza", hint: "Their daughter Maria is in the next row." }
      ]
    },
    {
      generation: 4,
      couples: [
        { unionId: "union-maria-enrico", directChild: "elisa-mariotti", hint: "Their daughter Elisa is below, with Giovanni." },
        { unionId: "union-angelo-palmarina", directChild: "giovanni-saracco", hint: "Their son Giovanni is below, with Elisa." }
      ]
    },
    {
      generation: 3,
      couples: [
        { unionId: "union-giovanni-elisa", directChild: "gloria-borgese", hint: "Their daughter Gloria is with Tom, under Where they meet." }
      ]
    }
  ];
}

function sideSection(data, id, title, intro, blocks) {
  const section = document.createElement("section");
  section.className = `ft-side ft-${id}`;
  section.id = `side-${id}`;
  const h = document.createElement("h2");
  h.textContent = title;
  const p = document.createElement("p");
  p.textContent = intro;
  section.append(h, p);
  blocks.forEach((block, index) => {
    section.appendChild(generation(data, block));
    if (index < blocks.length - 1) section.appendChild(spine("The line continues down"));
  });
  return section;
}

function meetSection(data) {
  const section = document.createElement("section");
  section.className = "ft-side ft-meet";
  section.id = "side-meet";
  const h = document.createElement("h2");
  h.textContent = "Where they meet";
  const p = document.createElement("p");
  p.textContent = "Tom, from the Borgese side, and Gloria, from Nana's side. Their son Andrew is Dante and Gio's father.";
  section.append(h, p, generation(data, {
    generation: 2,
    couples: [
      { unionId: "union-tom-gloria", directChild: "andrew-borgese", hint: "Their son Andrew is below, with Jeanne." }
    ]
  }));
  section.appendChild(spine("Their son"));
  section.appendChild(parentsRow(data));
  section.appendChild(spine("Their sons"));
  section.appendChild(generation(data, {
    generation: 0,
    people: ["dante-borgese", "gio-borgese"]
  }));
  return section;
}

function parentsRow(data) {
  const wrap = document.createElement("div");
  wrap.className = "ft-gen";
  const h = document.createElement("h3");
  h.textContent = GEN[1];
  wrap.appendChild(h);
  const row = document.createElement("div");
  row.className = "ft-gen-row";
  row.appendChild(coupleBox(data, "union-andrew-jeanne", ["dante-borgese", "gio-borgese"], "Dante and Gio are their sons, in the next row."));
  const jeanne = document.createElement("div");
  jeanne.className = "ft-jeanne";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ft-sibs-btn";
  btn.textContent = "Show Jeanne's family";
  btn.setAttribute("aria-expanded", "false");
  const panel = document.createElement("div");
  panel.hidden = true;
  panel.className = "ft-jeanne-panel";
  panel.append(
    paragraph("Jeanne's parents and grandparents, from a relative's family tree. No records were attached there. People who may be living are names only."),
    generation(data, {
      generation: 4,
      couples: [{ unionId: "union-michael-agnes", directChild: "walter-callagy", hint: "Their son Walter is below." }]
    }),
    spine("Their son"),
    generation(data, {
      generation: 3,
      couples: [
        { unionId: "union-lawrence", directChild: "joseph-collins", hint: "His son Joseph is below. Joseph's mother is not named." },
        { unionId: "union-walter-annette", directChild: "suzanne-callagy", hint: "Their daughter Suzanne is below, with Joseph." }
      ]
    }),
    spine("The next generation"),
    generation(data, {
      generation: 2,
      couples: [{ unionId: "union-joseph-suzanne", directChild: "jeanne-collins", hint: "Their daughter Jeanne is in Parents, with Andrew." }]
    })
  );
  btn.addEventListener("click", () => toggle(btn, panel, "Show Jeanne's family", "Hide Jeanne's family"));
  jeanne.append(btn, panel);
  wrap.append(row, jeanne);
  return wrap;
}

function generation(data, block) {
  const wrap = document.createElement("div");
  wrap.className = "ft-gen";
  const h = document.createElement("h3");
  h.textContent = GEN[block.generation] || "";
  wrap.appendChild(h);
  if (block.people) {
    const row = document.createElement("div");
    row.className = "ft-pair";
    for (const id of block.people) row.appendChild(personCard(data.peopleById[id], data));
    wrap.appendChild(row);
    return wrap;
  }
  const row = document.createElement("div");
  row.className = "ft-gen-row";
  for (const spec of block.couples) row.appendChild(coupleBox(data, spec.unionId, spec.directChild, spec.hint));
  wrap.appendChild(row);
  return wrap;
}

function coupleBox(data, unionId, directChild, hint) {
  const union = data.unions.find((item) => item.id === unionId);
  const direct = new Set(Array.isArray(directChild) ? directChild : directChild ? [directChild] : []);
  const box = document.createElement("article");
  box.className = "ft-couple";
  const pair = document.createElement("div");
  pair.className = "ft-pair";
  union.partners.forEach((id, index) => {
    if (index) {
      const and = document.createElement("span");
      and.className = "ft-and";
      and.textContent = "and";
      pair.appendChild(and);
    }
    pair.appendChild(personCard(data.peopleById[id], data));
  });
  box.appendChild(pair);
  const livingPartner = union.partners.some((id) => data.peopleById[id].living);
  if (union.label && !livingPartner) {
    const label = document.createElement("p");
    label.className = "ft-union-label";
    label.textContent = union.label;
    box.appendChild(label);
  } else if (union.partners.length > 1) {
    const label = document.createElement("p");
    label.className = "ft-union-label";
    label.textContent = "A couple";
    box.appendChild(label);
  }
  if (hint) box.appendChild(paragraph(hint));
  const others = union.children.filter((child) => !direct.has(child.id));
  if (others.length) box.appendChild(siblingControl(data, union, others));
  return box;
}

function siblingControl(data, union, others) {
  const wrap = document.createElement("div");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ft-sibs-btn";
  const show = `Show brothers and sisters (${others.length})`;
  btn.textContent = show;
  btn.setAttribute("aria-expanded", "false");
  const panel = document.createElement("div");
  panel.hidden = true;
  panel.className = "ft-sibs";
  const lead = document.createElement("p");
  lead.className = "ft-branch-label";
  lead.textContent = "Brothers and sisters. They are not on the straight line down to Dante and Gio.";
  panel.appendChild(lead);
  if (union.orderNote) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = union.orderNote;
    panel.appendChild(note);
  }
  for (const child of others) {
    const group = document.createElement("div");
    group.className = "ft-branch";
    group.appendChild(personCard(data.peopleById[child.id], data));
    const link = document.createElement("p");
    link.className = "note";
    link.appendChild(pill(child.confidence));
    panelMark(link, child.confidence);
    group.appendChild(link);
    branchUnder(group, child.id, data, union.id);
    panel.appendChild(group);
  }
  btn.addEventListener("click", () => toggle(btn, panel, show, "Hide brothers and sisters"));
  wrap.append(btn, panel);
  return wrap;
}

function panelMark(node, confidence) {
  node.append(document.createTextNode(confidence === "confirmed" ? " A record connects them." : " This link is not fully proved."));
}

function branchUnder(group, personId, data, fromUnionId) {
  const unions = (data.marriagesOf[personId] || []).filter((union) => union.id !== fromUnionId);
  for (const union of unions) {
    if (!union.children.length && union.partners.length < 2) continue;
    const nest = document.createElement("div");
    nest.className = "ft-nest";
    const label = document.createElement("p");
    label.className = "ft-branch-label";
    label.textContent = "Their family";
    const row = document.createElement("div");
    row.className = "ft-pair";
    for (const id of union.partners) {
      if (id !== personId) row.appendChild(personCard(data.peopleById[id], data));
    }
    for (const child of union.children) row.appendChild(personCard(data.peopleById[child.id], data));
    nest.append(label, row);
    group.appendChild(nest);
    for (const child of union.children) branchUnder(nest, child.id, data, union.id);
  }
}

function personCard(person, data) {
  const model = cardModel(person);
  const a = document.createElement("a");
  a.className = "ft-card" + (model.living ? " is-living" : "");
  a.href = `person.html?id=${encodeURIComponent(person.id)}`;
  a.appendChild(photoSlot(person, data));
  const name = document.createElement("strong");
  name.className = "ft-name";
  name.textContent = model.name;
  a.appendChild(name);
  if (model.aka.length) {
    const aka = document.createElement("span");
    aka.className = "ft-aka";
    aka.textContent = "Also " + model.aka.join(", ");
    a.appendChild(aka);
  }
  a.appendChild(pill(model.marker));
  if (model.living) {
    const only = document.createElement("span");
    only.className = "ft-only";
    only.textContent = "Name only";
    a.appendChild(only);
  } else {
    for (const line of model.lines) {
      const span = document.createElement("span");
      span.className = "ft-line";
      span.textContent = line;
      a.appendChild(span);
    }
  }
  return a;
}

function photoSlot(person, data) {
  const slot = document.createElement("span");
  slot.className = "ft-photo";
  const portrait = portraitFor(person, data.images);
  if (portrait && !person.living) {
    const img = document.createElement("img");
    img.src = portrait.file;
    img.alt = "";
    slot.appendChild(img);
    return slot;
  }
  slot.classList.add("is-placeholder");
  slot.appendChild(silhouette());
  const letters = document.createElement("span");
  letters.className = "ft-initials";
  letters.textContent = initials(person.displayName);
  const soon = document.createElement("span");
  soon.className = "ft-soon";
  soon.textContent = "Photo coming soon";
  slot.append(letters, soon);
  return slot;
}

function spine(text) {
  const div = document.createElement("div");
  div.className = "ft-spine";
  div.setAttribute("aria-hidden", "true");
  const bar = document.createElement("span");
  bar.className = "ft-bar";
  const label = document.createElement("span");
  label.textContent = text;
  div.append(bar, label, bar.cloneNode());
  return div;
}

function paragraph(text) {
  const p = document.createElement("p");
  p.className = "ft-hint";
  p.textContent = text;
  return p;
}

function toggle(btn, panel, showText, hideText) {
  panel.hidden = !panel.hidden;
  const open = !panel.hidden;
  btn.setAttribute("aria-expanded", String(open));
  btn.textContent = open ? hideText : showText;
}

function textList(data) {
  const wrap = document.createElement("div");
  const intro = document.createElement("p");
  intro.textContent = "The same people, in reading order. The straight line is the one that reaches Dante and Gio. Brothers and sisters are marked.";
  wrap.appendChild(intro);
  wrap.append(listSide("Borgese side", borgeseBlocks(), data), listSide("Nana's side", nanaBlocks(), data));
  const meet = document.createElement("h3");
  meet.textContent = "Where they meet";
  const ul = document.createElement("ul");
  ul.className = "person-list";
  addCouple(ul, data, "union-tom-gloria", "andrew-borgese");
  addCouple(ul, data, "union-andrew-jeanne", ["dante-borgese", "gio-borgese"]);
  for (const id of ["dante-borgese", "gio-borgese"]) {
    const li = document.createElement("li");
    li.appendChild(linkOnly(data.peopleById[id]));
    ul.appendChild(li);
  }
  wrap.append(meet, ul);
  return wrap;
}

function listSide(title, blocks, data) {
  const box = document.createElement("div");
  const h = document.createElement("h3");
  h.textContent = title;
  box.appendChild(h);
  for (const block of blocks) {
    const h4 = document.createElement("h4");
    h4.textContent = GEN[block.generation];
    const ul = document.createElement("ul");
    ul.className = "person-list";
    for (const spec of block.couples) addCouple(ul, data, spec.unionId, spec.directChild);
    box.append(h4, ul);
  }
  return box;
}

function addCouple(ul, data, unionId, directChild) {
  const union = data.unions.find((item) => item.id === unionId);
  const direct = new Set(Array.isArray(directChild) ? directChild : directChild ? [directChild] : []);
  const li = document.createElement("li");
  union.partners.forEach((id, index) => {
    if (index) li.append(document.createTextNode(" and "));
    li.appendChild(linkOnly(data.peopleById[id]));
  });
  const kids = document.createElement("ul");
  for (const child of union.children) {
    const kid = document.createElement("li");
    kid.appendChild(linkOnly(data.peopleById[child.id]));
    if (direct.has(child.id)) kid.append(document.createTextNode(" — continues to Dante and Gio"));
    else kid.append(document.createTextNode(" — brother or sister, not the straight line"));
    kids.appendChild(kid);
  }
  li.appendChild(kids);
  ul.appendChild(li);
}

function linkOnly(person) {
  const a = document.createElement("a");
  a.href = `person.html?id=${encodeURIComponent(person.id)}`;
  a.textContent = person.living ? `${person.displayName} (name only)` : person.displayName;
  return a;
}
