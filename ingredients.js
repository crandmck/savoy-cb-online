(function (root) {
  "use strict";
  const { normalize } = typeof module !== "undefined" && module.exports
    ? require("./search.js") : root.SavoySearch;

  function ingredientGroups(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Expected an object mapping ingredient categories to arrays.");
    }
    const values = new Set();
    return Object.entries(data).map(([key, entries]) => {
      const title = key.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
      if (!title || !Array.isArray(entries)) {
        throw new Error(`Ingredient category "${key}" needs a name and an array.`);
      }
      for (const [index, entry] of entries.entries()) {
        if (!entry || typeof entry.value !== "string" || !entry.value.trim()
            || typeof entry.label !== "string" || !entry.label.trim()) {
          throw new Error(`Ingredient ${index + 1} in "${key}" needs nonempty value and label strings.`);
        }
        const value = normalize(entry.value);
        if (values.has(value)) throw new Error(`Duplicate ingredient search value: "${entry.value}".`);
        values.add(value);
      }
      return { label: title.charAt(0).toUpperCase() + title.slice(1), entries };
    });
  }
  const api = { ingredientGroups };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SavoyIngredients = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
