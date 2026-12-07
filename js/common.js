const FILES = ["people", "unions", "sources", "images", "timeline", "groups"];

export async function loadFamily() {
  const parts = await Promise.all(
    FILES.map((name) => fetch(`data/${name}.json`).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${name}`);
      return r.json();
    }))
  );
  const [people, unions, sources, images, timeline, groups] = parts;
  const peopleById = Object.fromEntries(people.map((p) => [p.id, p]));
  const sourceById = Object.fromEntries(sources.map((s) => [s.id, s]));
  const imageById = Object.fromEntries(images.map((img) => [img.id, img]));
  const parentOf = {};
  const marriagesOf = {};
  for (const union of unions) {
    for (const child of union.children) parentOf[child.id] = { union, link: child };
    for (const id of union.partners) {
      (marriagesOf[id] ||= []).push(union);
    }
  }
  return { people, unions, sources, images, timeline, groups, peopleById, sourceById, imageById, parentOf, marriagesOf };
}

export function pill(confidence) {
  const labels = {
    confirmed: "Confirmed",
    likely: "Likely",
    possible: "Possible",
    "family-story": "Family story",
    history: "History",
    living: "Living"
  };
  const tips = {
    confirmed: "A record says this.",
    likely: "Records point to this. It is not fully proved.",
    possible: "A record might name this person. The image was not opened, or the reading is uncertain. Weaker than Likely.",
    "family-story": "Told by Nana or written in a relative's tree. Not proved by a record we have opened.",
    history: "Well-known history, to show the times. Not a family fact.",
    living: "This person is living, or may be. We show a name only."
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
        span.textContent = ` Covers ${src.covers}.`;
        li.appendChild(span);
      }
    } else {
      li.textContent = src.covers ? `${src.title}. Covers ${src.covers}.` : src.title;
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
