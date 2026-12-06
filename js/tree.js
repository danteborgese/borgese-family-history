import { loadFamily, mountPanzoom, renderCard, showError } from "./common.js";

loadFamily().then((data) => {
  const unplacedIds = new Set((data.groups.unplaced || []).map((item) => item.id));
  const layout = layoutTree(data, unplacedIds);
  const viewport = document.querySelector("#tree-view");
  const content = viewport.querySelector(".pan-content");
  content.style.width = layout.width + "px";
  content.style.height = layout.height + "px";
  content.appendChild(drawLines(data, layout, unplacedIds));
  for (const [id, box] of Object.entries(layout.positions)) {
    const card = renderCard(data.peopleById[id]);
    card.style.position = "absolute";
    card.style.left = box.x + "px";
    card.style.top = box.y + "px";
    card.style.width = box.w + "px";
    card.style.minHeight = box.h + "px";
    content.appendChild(card);
  }
  const pan = mountPanzoom(viewport);
  const select = document.querySelector("#jump");
  const jumpIds = Object.keys(layout.positions).sort((a, b) =>
    data.peopleById[a].displayName.localeCompare(data.peopleById[b].displayName)
  );
  for (const id of jumpIds) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = data.peopleById[id].displayName;
    select.appendChild(opt);
  }
  function go(id) {
    if (!layout.positions[id]) return;
    select.value = id;
    pan.centerOn(layout.positions[id]);
  }
  select.addEventListener("change", () => go(select.value));
  document.querySelector("#zoom-in").addEventListener("click", () => pan.zoomBy(1.2));
  document.querySelector("#zoom-out").addEventListener("click", () => pan.zoomBy(1 / 1.2));
  document.querySelector("#zoom-fit").addEventListener("click", () => pan.fit(layout.width, layout.height));
  document.querySelector("#zoom-read").addEventListener("click", () => {
    pan.readable();
    go(select.value || "paul-borgese");
  });
  go("paul-borgese");

  const notes = document.querySelector("#order-notes");
  for (const union of data.unions) {
    if (!union.orderNote) continue;
    const li = document.createElement("li");
    li.textContent = union.orderNote;
    notes.appendChild(li);
  }

  const aside = document.querySelector("#unplaced");
  for (const item of data.groups.unplaced || []) {
    const person = data.peopleById[item.id];
    const wrap = document.createElement("div");
    wrap.appendChild(renderCard(person));
    const p = document.createElement("p");
    p.className = "note";
    p.textContent = item.note;
    wrap.appendChild(p);
    aside.appendChild(wrap);
  }

  const list = document.querySelector("#tree-list");
  const seen = new Set();
  const ul = document.createElement("ul");
  ul.className = "person-list";
  const childIds = new Set(data.unions.flatMap((u) => u.children.map((c) => c.id)));
  for (const union of data.unions) {
    if (union.partners.some((id) => childIds.has(id))) continue;
    const li = document.createElement("li");
    fillUnion(li, union, data, seen, 0);
    ul.appendChild(li);
  }
  list.appendChild(ul);
}).catch(showError);

function fillUnion(li, union, data, seen, depth) {
  if (depth > 8) return;
  const names = document.createElement("span");
  union.partners.forEach((id, index) => {
    if (index) names.append(document.createTextNode(" and "));
    names.appendChild(personLink(data.peopleById[id]));
    seen.add(id);
  });
  li.appendChild(names);
  if (union.label) {
    const em = document.createElement("span");
    em.className = "quiet";
    const livingPartner = union.partners.some((id) => data.peopleById[id].living);
    em.textContent = livingPartner ? " — married" : " — " + union.label;
    li.appendChild(em);
  }
  if (!union.children.length) return;
  const ul = document.createElement("ul");
  for (const child of union.children) {
    const childLi = document.createElement("li");
    const marriages = (data.marriagesOf[child.id] || []).filter((item) => item.id !== union.id);
    if (marriages.length && !seen.has(child.id)) fillUnion(childLi, marriages[0], data, seen, depth + 1);
    else {
      childLi.appendChild(personLink(data.peopleById[child.id]));
      seen.add(child.id);
    }
    ul.appendChild(childLi);
  }
  li.appendChild(ul);
}

function personLink(person) {
  const a = document.createElement("a");
  a.href = `person.html?id=${encodeURIComponent(person.id)}`;
  a.textContent = person.displayName;
  if (person.living) a.append(document.createTextNode(" (living, name only)"));
  return a;
}

function layoutTree(data, unplacedIds) {
  const gen = {};
  function depth(id, stack) {
    if (unplacedIds.has(id)) return 0;
    if (gen[id] != null) return gen[id];
    if (stack.has(id)) return 0;
    stack.add(id);
    const parents = data.parentOf[id]?.union.partners || [];
    let d = 0;
    if (parents.length) d = 1 + Math.max(...parents.map((pid) => depth(pid, stack)));
    gen[id] = d;
    return d;
  }
  for (const person of data.people) depth(person.id, new Set());
  for (let round = 0; round < 8; round++) {
    for (const union of data.unions) {
      if (union.partners.some((id) => unplacedIds.has(id))) continue;
      const g = Math.max(...union.partners.map((id) => gen[id] || 0));
      for (const id of union.partners) gen[id] = g;
    }
    for (const person of data.people) {
      const parents = data.parentOf[person.id]?.union.partners || [];
      if (!parents.length || unplacedIds.has(person.id)) continue;
      const need = 1 + Math.max(...parents.map((id) => gen[id] || 0));
      if ((gen[person.id] || 0) < need) gen[person.id] = need;
    }
  }

  const seq = {};
  let n = 0;
  const seen = new Set();
  function visit(id) {
    if (!id || seen.has(id) || unplacedIds.has(id)) return;
    seen.add(id);
    seq[id] = n++;
    const union = (data.marriagesOf[id] || [])[0];
    if (!union) return;
    for (const pid of union.partners) {
      if (!seen.has(pid) && !unplacedIds.has(pid)) {
        seen.add(pid);
        seq[pid] = n++;
      }
    }
    for (const child of union.children) visit(child.id);
  }
  const preferred = [
    "lucia-cherry", "angelo-saracco", "tommaso-borgese", "rose-farrinella",
    "michael-callagy", "lawrence-collins"
  ];
  const roots = data.people.filter((p) => !data.parentOf[p.id] && !unplacedIds.has(p.id));
  roots.sort((a, b) => {
    const ia = preferred.indexOf(a.id);
    const ib = preferred.indexOf(b.id);
    return (ia < 0 ? 50 : ia) - (ib < 0 ? 50 : ib);
  });
  for (const root of roots) visit(root.id);
  for (const person of data.people) visit(person.id);

  const rows = {};
  for (const person of data.people) {
    if (unplacedIds.has(person.id)) continue;
    const g = gen[person.id] || 0;
    (rows[g] ||= []).push(person.id);
  }
  const CARD_W = 214;
  const GAP_X = 26;
  const ROW_H = 210;
  const positions = {};
  let width = 0;
  for (const g of Object.keys(rows)) {
    rows[g].sort((a, b) => seq[a] - seq[b]);
    rows[g].forEach((id, index) => {
      const person = data.peopleById[id];
      const h = person.living ? 150 : 188;
      positions[id] = { x: 20 + index * (CARD_W + GAP_X), y: 24 + Number(g) * ROW_H, w: CARD_W, h };
      width = Math.max(width, positions[id].x + CARD_W + 30);
    });
  }
  const maxGen = Math.max(...Object.keys(rows).map(Number));
  return { positions, width, height: 40 + (maxGen + 1) * ROW_H };
}

function drawLines(data, layout, unplacedIds) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "tree-svg");
  svg.setAttribute("width", layout.width);
  svg.setAttribute("height", layout.height);
  const ns = "http://www.w3.org/2000/svg";
  for (const union of data.unions) {
    const partners = union.partners.filter((id) => layout.positions[id] && !unplacedIds.has(id));
    const kids = union.children.filter((child) => layout.positions[child.id]);
    if (!partners.length) continue;
    const dash = union.confidence === "confirmed" ? "" : "6 5";
    const color = union.confidence === "confirmed" ? "#2f5d45" : union.confidence === "likely" ? "#8a5a12" : "#6b3a68";
    if (partners.length === 2) {
      const a = layout.positions[partners[0]];
      const b = layout.positions[partners[1]];
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", a.x + a.w / 2);
      line.setAttribute("y1", a.y + a.h / 2);
      line.setAttribute("x2", b.x + b.w / 2);
      line.setAttribute("y2", b.y + b.h / 2);
      line.setAttribute("stroke", color);
      line.setAttribute("stroke-width", "2");
      if (dash) line.setAttribute("stroke-dasharray", dash);
      svg.appendChild(line);
    }
    if (!kids.length) continue;
    const bottoms = partners.map((id) => layout.positions[id].y + layout.positions[id].h);
    const fromY = Math.max(...bottoms);
    const fromX = partners.reduce((sum, id) => sum + layout.positions[id].x + layout.positions[id].w / 2, 0) / partners.length;
    const childCenters = kids.map((child) => layout.positions[child.id].x + layout.positions[child.id].w / 2);
    const busY = Math.min(...kids.map((child) => layout.positions[child.id].y)) - 18;
    const down = document.createElementNS(ns, "line");
    down.setAttribute("x1", fromX);
    down.setAttribute("y1", fromY);
    down.setAttribute("x2", fromX);
    down.setAttribute("y2", busY);
    down.setAttribute("stroke", color);
    down.setAttribute("stroke-width", "2");
    if (dash) down.setAttribute("stroke-dasharray", dash);
    svg.appendChild(down);
    const bus = document.createElementNS(ns, "line");
    bus.setAttribute("x1", Math.min(...childCenters, fromX));
    bus.setAttribute("y1", busY);
    bus.setAttribute("x2", Math.max(...childCenters, fromX));
    bus.setAttribute("y2", busY);
    bus.setAttribute("stroke", color);
    bus.setAttribute("stroke-width", "2");
    svg.appendChild(bus);
    for (const child of kids) {
      const box = layout.positions[child.id];
      const drop = document.createElementNS(ns, "line");
      drop.setAttribute("x1", box.x + box.w / 2);
      drop.setAttribute("y1", busY);
      drop.setAttribute("x2", box.x + box.w / 2);
      drop.setAttribute("y2", box.y);
      drop.setAttribute("stroke", color);
      drop.setAttribute("stroke-width", "2");
      if (child.confidence !== "confirmed") drop.setAttribute("stroke-dasharray", "6 5");
      svg.appendChild(drop);
    }
  }
  return svg;
}
