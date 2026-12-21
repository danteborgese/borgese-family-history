import { loadFamily, pill, sourceList, showError } from "./common.js";

const L = window.L;
const GEN_LABEL = {
  5: "Great-great-great-grandparents",
  4: "Great-great-grandparents",
  3: "Great-grandparents",
  2: "Grandparents"
};
const GENERATIONS = [
  { id: "all", label: "All generations" },
  { id: "5", label: GEN_LABEL[5] },
  { id: "4", label: GEN_LABEL[4] },
  { id: "3", label: GEN_LABEL[3] },
  { id: "2", label: GEN_LABEL[2] }
];
const ZOOMS = [
  { id: "all", label: "Whole map" },
  { id: "italy", label: "Italy" },
  { id: "united-states", label: "United States" },
  { id: "argentina", label: "Argentina" }
];
const ROLE_NOTE = {
  port: "A ship sailed from here. The pages do not call it a home.",
  mailing: "A mailing address on a record. The street stays on the person page.",
  region: "The page names a county or a region, not a town. The dot marks that area.",
  visit: "A visit in a family story. Not a home of the person named here."
};
const ROUTE_NOTE = {
  sailed: "The line stops at the last place that note names.",
  visit: "A visit in a family story, not a move to a new home."
};
const ROUTE_WORD = { sailed: "Sailed", visit: "Visit", trip: "Trip" };
const COLORS = {
  confirmed: "#2f5d45",
  likely: "#8a5a12",
  possible: "#3d4f5f",
  "family-story": "#6b3a68"
};
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = { generation: "all", selected: null };
let family;
let mapData;
let map;
let markerLayer;
let lineLayer;
const placeById = {};
const routeById = {};
const markers = new Map();

Promise.all([
  loadFamily(),
  fetch("data/map.json").then((response) => {
    if (!response.ok) throw new Error("Could not load the map");
    return response.json();
  })
]).then(([data, places]) => {
  family = data;
  mapData = places;
  for (const place of mapData.places) placeById[place.id] = place;
  for (const route of mapData.routes) routeById[route.id] = route;
  if (!L) throw new Error("The map library did not load");
  buildMap();
  buildFilters();
  renderOmitted();
  renderAll();
  const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
  requestAnimationFrame(() => {
    map.invalidateSize();
    if (placeById[hash]) selectPlace(hash, { focus: true, hash: false });
    else if (routeById[hash]) selectRoute(hash, { hash: false });
    else fitVisible("all");
  });
}).catch(showError);

function claimMatches(claim, generation) {
  if (generation === "all") return true;
  if (String(claim.generation) === generation) return true;
  return (claim.also || []).some((item) => String(item.generation) === generation);
}

function visibleClaims(place) {
  return (place.claims || []).filter((claim) => claimMatches(claim, state.generation));
}

function findClaim(ref) {
  const place = placeById[ref.placeId];
  if (!place) return null;
  return (place.claims || []).find((claim) => (
    claim.personId === ref.personId
    && claim.part === ref.part
    && (claim.label || "") === (ref.label || "")
  )) || null;
}

function routeMatches(route) {
  return route.refs.every((ref) => {
    const claim = findClaim(ref);
    return claim && claimMatches(claim, state.generation);
  });
}

function visiblePlaces() {
  return mapData.places.filter((place) => visibleClaims(place).length);
}

function visibleRoutes() {
  return mapData.routes.filter(routeMatches);
}

function strongest(claims) {
  return claims.reduce((best, claim) => {
    const rank = { confirmed: 4, likely: 3, possible: 2, "family-story": 1 };
    return rank[claim.confidence] > rank[best] ? claim.confidence : best;
  }, "family-story");
}

function buildMap() {
  map = L.map("family-map", {
    scrollWheelZoom: false,
    minZoom: 2,
    maxZoom: 13,
    zoomAnimation: !reduce,
    fadeAnimation: !reduce
  });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 13,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  map.setView([32, -30], 2);
  markerLayer = L.layerGroup().addTo(map);
  lineLayer = L.layerGroup().addTo(map);
  window.addEventListener("resize", () => map.invalidateSize());
}

function buildFilters() {
  const gens = document.querySelector("#gen-filters");
  for (const item of GENERATIONS) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.gen = item.id;
    button.addEventListener("click", () => {
      state.generation = item.id;
      if (state.selected && !selectionStillVisible()) state.selected = null;
      renderAll();
      fitVisible("all");
    });
    gens.appendChild(button);
  }
  const zooms = document.querySelector("#zoom-filters");
  for (const item of ZOOMS) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.zoom = item.id;
    button.textContent = item.label;
    button.addEventListener("click", () => fitVisible(item.id));
    zooms.appendChild(button);
  }
}

function renderAll() {
  updateGenButtons();
  renderMap();
  renderLists();
  renderDetail();
}

function updateGenButtons() {
  for (const button of document.querySelectorAll("#gen-filters button")) {
    const id = button.dataset.gen;
    const count = mapData.places.filter((place) => place.claims.some((claim) => claimMatches(claim, id))).length;
    button.textContent = `${GENERATIONS.find((item) => item.id === id).label} · ${count}`;
    button.setAttribute("aria-pressed", id === state.generation ? "true" : "false");
  }
  for (const button of document.querySelectorAll("#zoom-filters button")) {
    const id = button.dataset.zoom;
    const places = id === "all" ? visiblePlaces() : visiblePlaces().filter((place) => place.group === id);
    button.disabled = places.length === 0;
  }
}

function renderMap() {
  markerLayer.clearLayers();
  lineLayer.clearLayers();
  markers.clear();
  for (const route of visibleRoutes()) {
    const latlngs = route.stops.map((id) => [placeById[id].lat, placeById[id].lng]);
    const line = L.polyline(latlngs, lineStyle(route.confidence, state.selected && state.selected.type === "route" && state.selected.id === route.id));
    line.on("click", () => selectRoute(route.id, { scroll: true }));
    line.bindTooltip(route.stops.map((id) => placeById[id].name).join(" → "), { className: "map-tip", sticky: true });
    line.addTo(lineLayer);
  }
  for (const place of visiblePlaces()) {
    const claims = visibleClaims(place);
    const confidence = strongest(claims);
    const on = state.selected && state.selected.type === "place" && state.selected.id === place.id;
    const marker = place.role === "port"
      ? L.marker([place.lat, place.lng], { icon: portIcon(confidence, on), keyboard: false })
      : L.circleMarker([place.lat, place.lng], pinStyle(confidence, on));
    marker.on("click", () => selectPlace(place.id, { scroll: true }));
    marker.bindTooltip(place.name, { className: "map-tip", direction: "top", offset: [0, -8] });
    marker.addTo(markerLayer);
    markers.set(place.id, marker);
  }
}

function pinStyle(confidence, on) {
  const hollow = confidence === "family-story" || confidence === "possible";
  return {
    radius: on ? 12 : 8,
    color: COLORS[confidence],
    weight: on ? 4 : 3,
    fillColor: hollow ? "#fffaf3" : COLORS[confidence],
    fillOpacity: 1,
    dashArray: hollow ? "2 3" : null
  };
}

function portIcon(confidence, on) {
  const hollow = confidence === "family-story" || confidence === "possible";
  const size = on ? 20 : 16;
  return L.divIcon({
    className: "map-port-icon",
    html: `<span class="map-port pin-${confidence}${hollow ? " is-hollow" : ""}${on ? " is-on" : ""}"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2]
  });
}

function lineStyle(confidence, on) {
  const dashed = confidence === "family-story" || confidence === "possible";
  return {
    color: COLORS[confidence],
    weight: on ? 6 : 3,
    opacity: 0.9,
    dashArray: confidence === "family-story" ? "8 7" : confidence === "possible" ? "2 6" : null,
    lineCap: dashed ? "butt" : "round"
  };
}

function renderLists() {
  const places = document.querySelector("#place-list");
  places.textContent = "";
  const shown = visiblePlaces();
  if (!shown.length) {
    const p = document.createElement("p");
    p.className = "quiet";
    p.textContent = "No mapped place for this generation. Living people are names only, and no town is on their pages.";
    places.appendChild(p);
  }
  for (const place of shown) {
    places.appendChild(listButton(place.name, place.region || roleWord(place.role), strongest(visibleClaims(place)), () => {
      selectPlace(place.id, { focus: true, scroll: true });
    }, state.selected && state.selected.type === "place" && state.selected.id === place.id));
  }
  const routes = document.querySelector("#route-list");
  routes.textContent = "";
  const paths = visibleRoutes();
  if (!paths.length) {
    const p = document.createElement("p");
    p.className = "quiet";
    p.textContent = "No path for this generation.";
    routes.appendChild(p);
  }
  for (const route of paths) {
    const title = route.stops.map((id) => placeById[id].name).join(" → ");
    routes.appendChild(listButton(`${ROUTE_WORD[route.role] || "Path"}: ${title}`, "", route.confidence, () => {
      selectRoute(route.id, { scroll: true });
      fitTo(route.stops.map((id) => placeById[id]));
    }, state.selected && state.selected.type === "route" && state.selected.id === route.id));
  }
}

function roleWord(role) {
  if (role === "port") return "Sailed from here";
  if (role === "mailing") return "Mailing address";
  if (role === "region") return "County or region";
  if (role === "visit") return "A visit";
  return "";
}

function listButton(title, meta, confidence, onClick, pressed) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-pressed", pressed ? "true" : "false");
  const name = document.createElement("span");
  name.textContent = title;
  button.appendChild(name);
  const side = document.createElement("span");
  side.className = "map-side";
  if (meta) {
    const small = document.createElement("span");
    small.className = "quiet";
    small.textContent = meta;
    side.appendChild(small);
  }
  side.appendChild(pill(confidence));
  button.appendChild(side);
  button.addEventListener("click", onClick);
  return button;
}

function renderDetail() {
  const root = document.querySelector("#map-detail");
  root.textContent = "";
  if (!state.selected) {
    const h = document.createElement("h2");
    h.textContent = "Choose a place";
    const p = document.createElement("p");
    p.textContent = "Tap a dot, or a name in the list. Each note keeps the label and the sources already on that person’s page.";
    root.append(h, p);
    return;
  }
  if (state.selected.type === "route") renderRouteDetail(root, routeById[state.selected.id]);
  else renderPlaceDetail(root, placeById[state.selected.id]);
}

function renderPlaceDetail(root, place) {
  const near = neighbors(place);
  if (near.length > 1) {
    const chooser = document.createElement("div");
    chooser.className = "map-chooser";
    const label = document.createElement("p");
    label.className = "quiet";
    label.textContent = "These places are close on the screen. Choose one.";
    chooser.appendChild(label);
    for (const other of near) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = other.name;
      button.setAttribute("aria-pressed", other.id === place.id ? "true" : "false");
      button.addEventListener("click", () => selectPlace(other.id, { focus: true, scroll: false }));
      chooser.appendChild(button);
    }
    root.appendChild(chooser);
  }
  const h = document.createElement("h2");
  h.textContent = place.name;
  root.appendChild(h);
  if (place.region) {
    const region = document.createElement("p");
    region.className = "quiet";
    region.textContent = place.region;
    root.appendChild(region);
  }
  if (ROLE_NOTE[place.role]) {
    const note = document.createElement("p");
    note.textContent = ROLE_NOTE[place.role];
    root.appendChild(note);
  }
  const claims = visibleClaims(place);
  const marks = new Set(claims.map((claim) => claim.confidence));
  if (marks.size > 1) {
    const mix = document.createElement("p");
    mix.className = "quiet";
    mix.textContent = "The dot uses the strongest mark. Each note below keeps its own.";
    root.appendChild(mix);
  }
  for (const claim of claims) root.appendChild(renderClaim(claim));
  const paths = visibleRoutes().filter((route) => route.stops.includes(place.id));
  if (paths.length) {
    const h2 = document.createElement("h3");
    h2.textContent = "Paths through here";
    root.appendChild(h2);
    for (const route of paths) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "map-path-btn";
      button.textContent = route.stops.map((id) => placeById[id].name).join(" → ");
      button.addEventListener("click", () => selectRoute(route.id, { scroll: false }));
      root.appendChild(button);
    }
  }
}

function renderRouteDetail(root, route) {
  const h = document.createElement("h2");
  h.textContent = route.stops.map((id) => placeById[id].name).join(" → ");
  root.appendChild(h);
  root.appendChild(pill(route.confidence));
  const kind = document.createElement("p");
  kind.textContent = ROUTE_NOTE[route.role] || "A path named on the person pages.";
  root.appendChild(kind);
  if (route.joinNote) {
    const join = document.createElement("p");
    join.textContent = route.joinNote;
    root.appendChild(join);
  }
  for (const ref of route.refs) {
    const claim = findClaim(ref);
    if (claim) root.appendChild(renderClaim(claim));
  }
}

function renderClaim(claim) {
  const block = document.createElement("div");
  block.className = "map-claim";
  const top = document.createElement("p");
  top.appendChild(pill(claim.confidence));
  const person = family.peopleById[claim.personId === "paul-borgese" ? "paul-borgese-1895" : claim.personId] || family.peopleById[claim.personId];
  const link = document.createElement("a");
  link.href = `person.html?id=${encodeURIComponent(person ? person.id : claim.personId)}`;
  link.textContent = person ? person.displayName : claim.personId;
  top.append(" ");
  top.appendChild(link);
  block.appendChild(top);
  const gen = document.createElement("p");
  gen.className = "quiet";
  gen.textContent = GEN_LABEL[claim.generation] || "";
  block.appendChild(gen);
  if (claim.label) {
    const label = document.createElement("p");
    label.className = "label";
    label.textContent = claim.label;
    block.appendChild(label);
  }
  const blurb = document.createElement("p");
  blurb.textContent = claim.blurb;
  block.appendChild(blurb);
  if (claim.conflict) {
    const conflict = document.createElement("p");
    conflict.className = "conflict";
    conflict.textContent = "Both versions stay on the person page.";
    block.appendChild(conflict);
  }
  if ((claim.also || []).length) {
    const also = document.createElement("p");
    also.append("Also named: ");
    claim.also.forEach((item, index) => {
      if (index) also.append(", ");
      const who = family.peopleById[item.personId === "paul-borgese" ? "paul-borgese-1895" : item.personId] || family.peopleById[item.personId];
      const a = document.createElement("a");
      a.href = `person.html?id=${encodeURIComponent(who ? who.id : item.personId)}`;
      a.textContent = who ? who.displayName : item.personId;
      also.appendChild(a);
    });
    also.append(".");
    block.appendChild(also);
  }
  block.appendChild(sourceList(claim.sourceIds, family));
  return block;
}

function neighbors(place) {
  if (!map) return [place];
  const origin = map.latLngToContainerPoint([place.lat, place.lng]);
  return visiblePlaces().filter((other) => {
    const point = map.latLngToContainerPoint([other.lat, other.lng]);
    return origin.distanceTo(point) < 36;
  });
}

function renderOmitted() {
  const list = document.querySelector("#left-off");
  for (const item of mapData.omitted || []) {
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = item.title;
    li.appendChild(strong);
    li.append(` ${item.text}`);
    list.appendChild(li);
  }
}

function selectionStillVisible() {
  if (!state.selected) return false;
  if (state.selected.type === "place") return visiblePlaces().some((place) => place.id === state.selected.id);
  return visibleRoutes().some((route) => route.id === state.selected.id);
}

function selectPlace(id, options = {}) {
  state.selected = { type: "place", id };
  if (options.hash !== false) history.replaceState(null, "", `#${id}`);
  renderAll();
  if (options.focus) {
    const place = placeById[id];
    const zoom = Math.min(12, Math.max(map.getZoom(), 11));
    map.once("moveend", () => {
      if (state.selected && state.selected.type === "place" && state.selected.id === id) renderDetail();
    });
    map.flyTo([place.lat, place.lng], zoom, { animate: !reduce, duration: reduce ? 0 : 0.55 });
  }
  revealDetail(options.scroll);
}

function selectRoute(id, options = {}) {
  state.selected = { type: "route", id };
  if (options.hash !== false) history.replaceState(null, "", `#${id}`);
  renderAll();
  revealDetail(options.scroll);
}

function revealDetail(scroll) {
  const detail = document.querySelector("#map-detail");
  if (scroll) detail.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
}

function fitVisible(group) {
  const places = group === "all" ? visiblePlaces() : visiblePlaces().filter((place) => place.group === group);
  fitTo(places);
}

function fitTo(places) {
  if (!places.length || !map) return;
  map.invalidateSize();
  const bounds = L.latLngBounds(places.map((place) => [place.lat, place.lng]));
  const maxZoom = places.length === 1 ? 12 : 8;
  map.fitBounds(bounds.pad(0.35), { maxZoom, animate: !reduce });
}
