export const CATEGORIES = [
  { id: "social", label: "Social" },
  { id: "apps", label: "Apps" },
  { id: "work", label: "Work" },
  { id: "finance", label: "Finance" },
  { id: "other", label: "Other" },
];

export function categoryLabel(id) {
  return CATEGORIES.find((category) => category.id === id)?.label || "Other";
}

const TILES = ["#b8432f", "#2f5d50", "#3d4f7c", "#8a5a2b", "#6b3f55", "#3f5e3a"];

export function tileColor(name) {
  const source = name || "Harbour";
  let hash = 0;
  for (const character of source) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return TILES[hash % TILES.length];
}

export function blankLogin() {
  return {
    id: crypto.randomUUID(),
    site: "",
    username: "",
    password: "",
    link: "",
    category: "social",
    image: "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}
