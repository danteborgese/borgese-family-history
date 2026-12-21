import { loadFamily, parentsOf, mountPanzoom, pill, showError } from "./common.js";

function fanNode(id) {
  return document.querySelector("#fan-" + id) || document.querySelector("#" + id);
}

loadFamily().then((data) => {
  const select = fanNode("who");
  if (!select) return;
  const people = data.people.slice().sort((a, b) => a.displayName.localeCompare(b.displayName));
  for (const person of people) {
    const opt = document.createElement("option");
    opt.value = person.id;
    opt.textContent = person.displayName + (person.living ? " (living)" : "");
    select.appendChild(opt);
  }
  const params = new URLSearchParams(location.search);
  const start = params.get("id") || "dante-borgese";
  select.value = data.peopleById[start] ? start : "paul-borgese-1895";
  const viewport = fanNode("view");
  const content = viewport.querySelector(".pan-content");
  const pan = mountPanzoom(viewport);
  const list = fanNode("list");

  function draw() {
    const id = select.value;
    if (location.pathname.endsWith("fan.html")) {
      history.replaceState(null, "", `fan.html?id=${encodeURIComponent(id)}`);
    }
    content.textContent = "";
    const size = 1180;
    content.style.width = size + "px";
    content.style.height = size + "px";
    content.appendChild(drawFan(id, data, size));
    list.textContent = "";
    const ul = document.createElement("ul");
    nest(id, data, ul, 0);
    list.appendChild(ul);
    if (viewport.clientWidth < 760) pan.focusPoint(size / 2, size / 2, 0.7, 90);
    else pan.fit(size, size);
  }
  select.addEventListener("change", draw);
  fanNode("zoom-in").addEventListener("click", () => pan.zoomBy(1.2));
  fanNode("zoom-out").addEventListener("click", () => pan.zoomBy(1 / 1.2));
  fanNode("zoom-fit").addEventListener("click", () => pan.fit(1180, 1180));
  draw();
}).catch(showError);

function drawFan(rootId, data, size) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "fan-svg");
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  svg.setAttribute("width", size);
  svg.setAttribute("height", size);
  svg.setAttribute("role", "img");
  const root = data.peopleById[rootId];
  svg.setAttribute("aria-label", `Fan chart of the ancestors of ${root.displayName}`);
  const cx = size / 2;
  const cy = size / 2;
  const maxGen = 5;
  const inner0 = 86;
  const ring = 100;
  for (let gen = maxGen; gen >= 1; gen--) {
    const n = 2 ** gen;
    const span = (Math.PI * 2) / n;
    const r0 = inner0 + (gen - 1) * ring;
    const r1 = r0 + ring - 6;
    for (let slot = 0; slot < n; slot++) {
      const person = personInSlot(data, rootId, gen, slot);
      const a0 = -Math.PI / 2 + slot * span;
      const a1 = a0 + span;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", wedge(cx, cy, r0, r1, a0, a1));
      const linkConf = person ? confidenceFor(data, person.id) : null;
      path.setAttribute("class", wedgeClass(person, linkConf));
      const mid = (a0 + a1) / 2;
      const name = person ? shortName(person) : "Not yet known";
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("dominant-baseline", "middle");
      const font = span > 0.7 ? 16 : span > 0.35 ? 13 : 10;
      text.setAttribute("font-size", font);
      const tr = (r0 + r1) / 2;
      const x = cx + Math.cos(mid) * tr;
      const y = cy + Math.sin(mid) * tr;
      let deg = (mid * 180) / Math.PI;
      if (deg > 90 || deg < -90) deg += 180;
      const labelText = person ? name : (span > 0.55 ? "Not yet known" : "");
      if (span > 0.9) {
        text.setAttribute("x", x);
        text.setAttribute("y", y);
      } else if (labelText) {
        text.setAttribute("transform", `translate(${x} ${y}) rotate(${deg})`);
      }
      text.textContent = labelText;
      if (person) {
        const a = document.createElementNS("http://www.w3.org/2000/svg", "a");
        a.setAttribute("href", `person.html?id=${encodeURIComponent(person.id)}`);
        const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
        title.textContent = person.living
          ? `${person.displayName}. Living. Name only.`
          : `${person.displayName}. ${label(linkConf || person.confidence)}.`;
        a.append(title, path, text);
        svg.appendChild(a);
      } else {
        path.setAttribute("class", "wedge-unknown");
        svg.append(path, text);
      }
    }
  }
  const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  circle.setAttribute("cx", cx);
  circle.setAttribute("cy", cy);
  circle.setAttribute("r", inner0 - 8);
  circle.setAttribute("class", root.living ? "wedge-living" : wedgeClass(root, root.confidence));
  const center = document.createElementNS("http://www.w3.org/2000/svg", "text");
  center.setAttribute("x", cx);
  center.setAttribute("y", cy - 6);
  center.setAttribute("text-anchor", "middle");
  center.setAttribute("font-size", "18");
  center.textContent = root.displayName;
  const sub = document.createElementNS("http://www.w3.org/2000/svg", "text");
  sub.setAttribute("x", cx);
  sub.setAttribute("y", cy + 18);
  sub.setAttribute("text-anchor", "middle");
  sub.setAttribute("font-size", "13");
  sub.textContent = root.living ? "Living — name only" : shortYears(root);
  const a = document.createElementNS("http://www.w3.org/2000/svg", "a");
  a.setAttribute("href", `person.html?id=${encodeURIComponent(root.id)}`);
  a.append(circle, center, sub);
  svg.appendChild(a);
  return svg;
}

function personInSlot(data, rootId, gen, slot) {
  let id = rootId;
  for (let step = gen - 1; step >= 0; step--) {
    const bit = (slot >> step) & 1;
    const parents = parentsOf(data, id);
    id = parents[bit];
    if (!id) return null;
  }
  return data.peopleById[id] || null;
}

function confidenceFor(data, id) {
  return data.parentOf[id]?.link.confidence || data.peopleById[id].confidence;
}

function wedgeClass(person, confidence) {
  if (!person) return "wedge-unknown";
  if (person.living) return "wedge-living";
  if (confidence === "confirmed") return "wedge-confirmed";
  if (confidence === "likely") return "wedge-likely";
  if (confidence === "possible") return "wedge-likely";
  return "wedge-family-story";
}

function shortName(person) {
  const parts = person.displayName.split(" ");
  const label = String(person.name || person.displayName || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (label.length <= 18) return label;
  const bits = label.split(" ");
  return bits[0] + " " + bits[bits.length - 1];
}

function shortYears(person) {
  if (!person.birth && !person.death) return "Years not recorded";
  const b = person.birth ? person.birth.date : "?";
  const d = person.death ? person.death.date : "—";
  return `${b} – ${d}`;
}

function label(confidence) {
  return { confirmed: "Confirmed", likely: "Likely", possible: "Possible", "family-story": "Family story" }[confidence] || "";
}

function wedge(cx, cy, r0, r1, a0, a1) {
  // Short arcs are drawn as lines. A thin outer slice then becomes a box
  // that sits outside the ring, so the rim is traced as a curve instead.
  const outer = arcPoints(cx, cy, r1, a0, a1);
  const inner = arcPoints(cx, cy, r0, a1, a0);
  return "M " + outer.concat(inner).map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(" L ") + " Z";
}

function arcPoints(cx, cy, r, a0, a1) {
  const step = 0.045;
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  const points = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return points;
}

function nest(id, data, ul, depth) {
  if (!id || depth > 6) return;
  const person = data.peopleById[id];
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = `person.html?id=${encodeURIComponent(id)}`;
  a.textContent = person.displayName;
  li.appendChild(a);
  li.appendChild(document.createTextNode(" "));
  li.appendChild(pill(person.living ? "living" : (data.parentOf[id]?.link.confidence || person.confidence)));
  if (!person.living) {
    const years = document.createElement("span");
    years.className = "quiet";
    years.textContent = " " + shortYears(person);
    li.appendChild(years);
  } else {
    const note = document.createElement("span");
    note.className = "quiet";
    note.textContent = " Living — name only";
    li.appendChild(note);
  }
  const parents = parentsOf(data, id).filter(Boolean);
  if (parents.length) {
    const child = document.createElement("ul");
    for (const parentId of parents) nest(parentId, data, child, depth + 1);
    li.appendChild(child);
  }
  ul.appendChild(li);
}
