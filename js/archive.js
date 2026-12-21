/** Shared encyclopedia helpers. Living people stay names and family links only. */

const SARACCO_HINTS = [
  "saracco", "mariotti", "mirto", "soave", "costanza", "cherry", "poughkeepsie",
  "castelnuovo", "pesaro", "rego park", "farmingdale", "cattolica"
];
const BORGESE_HINTS = [
  "borgese", "farinella", "farrinella", "portanova", "leone", "misilmeri",
  "hackensack", "palermo"
];

export function yearOf(value) {
  const match = String(value || "").match(/\d{4}/);
  return match ? match[0] : "";
}

export function maidenSurname(birthName) {
  const parts = String(birthName || "").trim().split(/\s+/);
  return parts.length ? parts[parts.length - 1] : "";
}

export function encyclopediaName(person) {
  const base = String(person.name || person.displayName || "").replace(/\s*\([^)]*\)\s*$/, "").trim()
    || person.name || person.displayName || "";
  const married = (person.married_names || person.marriedNames || [])[0];
  const birth = person.birth_name || person.birthName || "";
  let name = base;
  if (married && birth && married !== birth) {
    const maiden = maidenSurname(birth);
    if (maiden && !name.includes(`née ${maiden}`) && !name.includes(`nee ${maiden}`)) {
      name = `${name} (née ${maiden})`;
    }
  }
  if (person.living) return name;
  const years = lifespanYears(person);
  return years ? `${name} (${years})` : name;
}

export function shortName(person) {
  return encyclopediaName(person).replace(/\s*\([^)]*\d{4}[^)]*\)\s*$/, "").trim();
}

function compactLifeDate(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/about|or|before|after|unknown/i.test(raw)) return raw.replace(/^b\.\s*/i, "");
  return yearOf(raw) || raw;
}

export function lifespanYears(person) {
  if (!person || person.living) return "";
  const birth = compactLifeDate(person.birth_date || (person.birth && person.birth.date));
  const death = compactLifeDate(person.death_date || (person.death && person.death.date));
  if (birth && death) return `${birth}–${death}`;
  if (birth) return birth;
  if (death) return `d. ${death}`;
  return "";
}

export function lifespanLine(person) {
  if (!person || person.living) return "Living · name and links only";
  const birth = person.birth_date || (person.birth && person.birth.date) || "";
  const death = person.death_date || (person.death && person.death.date) || "";
  const place = person.death_place || person.birth_place || "";
  const bits = [];
  if (birth) bits.push(birth);
  if (death) bits.push(death);
  if (place) bits.push(place);
  return bits.join(" · ") || "Years not in our notes";
}

export function branchOf(person) {
  const hay = [
    person.id,
    person.name,
    person.birth_name,
    person.birthName,
    ...(person.places || []),
    ...(person.married_names || person.marriedNames || [])
  ].join(" ").toLowerCase();
  const saracco = SARACCO_HINTS.some((hint) => hay.includes(hint));
  const borgese = BORGESE_HINTS.some((hint) => hay.includes(hint));
  if (saracco && !borgese) return "saracco";
  if (borgese && !saracco) return "borgese";
  if (saracco && borgese) {
    if (/saracco|mariotti/.test(hay) && !/borgese/.test(person.id)) return "saracco";
    return "borgese";
  }
  return "borgese";
}

export function branchLabel(branch) {
  return branch === "saracco" ? "Saracco-Mariotti branch" : "Borgese branch";
}

export function verbatimFrom(text) {
  const match = String(text || "").match(/Verbatim:\s*"([\s\S]*?)"/);
  return match ? match[1] : "";
}

export function photosFor(person, photos) {
  if (!person || person.living) return [];
  return (photos || []).filter((photo) => (photo.people || []).includes(person.id));
}

export function storiesFor(person, stories) {
  if (!person || person.living) return [];
  return (stories || []).filter((story) => (story.people || []).includes(person.id));
}

export function sourcesFor(person, sources) {
  const ids = new Set(person.sources || []);
  return (sources || []).filter((source) => ids.has(source.id) || (source.people || []).includes(person.id));
}

export function familyOf(person, peopleById) {
  const pick = (ids) => (ids || []).map((id) => peopleById[id]).filter(Boolean);
  const parents = pick(person.parents);
  const spouses = pick(person.spouses);
  const children = pick(person.children);
  const siblings = [];
  for (const parent of parents) {
    for (const id of parent.children || []) {
      if (id !== person.id && peopleById[id] && !siblings.some((item) => item.id === id)) {
        siblings.push(peopleById[id]);
      }
    }
  }
  return { parents, spouses, children, siblings };
}

export function searchHaystack(person, sources) {
  const bits = [
    person.name,
    person.birth_name,
    ...(person.also_known_as || []),
    ...(person.married_names || []),
    ...(person.places || [])
  ];
  if (!person.living) {
    bits.push(person.birth_date, person.death_date, person.birth_place, person.death_place, person.summary);
  }
  for (const source of sources || []) {
    if ((source.people || []).includes(person.id) || (person.sources || []).includes(source.id)) {
      bits.push(source.title, source.date_covered, source.summary);
    }
  }
  return bits.filter(Boolean).join(" ").toLowerCase();
}

export function generationBucket(person) {
  if (person.living) return "living";
  const year = Number(yearOf(person.birth_date) || yearOf(person.death_date) || 0);
  if (!year) return "undated";
  if (year < 1903) return "early";
  if (year < 1915) return "mid";
  if (year <= 1972) return "later";
  return "later";
}

export function formatDate(value) {
  if (!value) return "";
  const iso = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!iso) return String(value);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${months[Number(iso[2]) - 1]} ${Number(iso[3])}, ${iso[1]}`;
}

export function pillEl(confidence) {
  const labels = {
    confirmed: "Confirmed",
    likely: "Likely",
    possible: "Possible",
    "family-story": "Family story",
    living: "Living",
    history: "History"
  };
  const span = document.createElement("span");
  span.className = `pill pill-${confidence}`;
  span.textContent = labels[confidence] || confidence;
  return span;
}
