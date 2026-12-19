/* Shared by the browser and the dependency-free Node search checks. */
(function (root) {
  "use strict";
  function normalize(value) {
    return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
  }
  function ingredientTerms(value) {
    return [...new Set(String(value).split(/[,\n]+/).map(normalize).filter(Boolean))];
  }
  function validateCollection(data) {
    if (!data || !Array.isArray(data.recipes) || !data.recipes.length) {
      throw new Error("Expected a JSON object with a nonempty recipes array.");
    }
    const ids = new Set();
    for (const [index, recipe] of data.recipes.entries()) {
      if (!recipe || typeof recipe.id !== "string" || !recipe.id || ids.has(recipe.id)
          || typeof recipe.name !== "string" || !recipe.name.trim()
          || !Array.isArray(recipe.ingredients) || !recipe.ingredients.length) {
        throw new Error(`Recipe ${index + 1} needs a unique id, a name, and a nonempty ingredients array.`);
      }
      for (const field of ["preparation", "preparation_source_text", "preparation_alternatives", "review_notes"]) {
        if (recipe[field] !== undefined && (!Array.isArray(recipe[field])
            || recipe[field].some(value => typeof value !== "string"))) {
          throw new Error(`Recipe ${index + 1} has an invalid ${field} list.`);
        }
      }
      for (const ingredient of recipe.ingredients) {
        if (!ingredient || !["raw", "original_text", "ingredient"].some(key =>
          typeof ingredient[key] === "string" && ingredient[key].trim())
          || (ingredient.annotations !== undefined && (!Array.isArray(ingredient.annotations)
            || ingredient.annotations.some(value => typeof value !== "string")))) {
          throw new Error(`Recipe ${index + 1} contains an invalid ingredient.`);
        }
      }
      ids.add(recipe.id);
    }
    return data;
  }
  function buildIndex(recipes) {
    return recipes.map(recipe => ({
      recipe,
      initial: normalize(recipe.name).charAt(0),
      name: normalize([recipe.name, ...(Array.isArray(recipe.index_names) ? recipe.index_names : [])].join(" ")),
      ingredients: normalize(recipe.ingredients.map(item =>
        [item.ingredient, item.original_text, item.raw, ...(item.annotations || [])].filter(Boolean).join(" ")).join(" ")),
    }));
  }
  function search(index, filters = {}) {
    const names = normalize(filters.name || "").split(" ").filter(Boolean);
    const ingredients = ingredientTerms(filters.ingredients || "");
    const letter = normalize(filters.letter || "");
    const result = index.filter(entry =>
      (!letter || entry.initial === letter)
      && names.every(term => entry.name.includes(term))
      && ingredients.every(term => entry.ingredients.includes(term))
      && (!filters.type || filters.type === "all" || entry.recipe.recipe_type === filters.type)
      && (!filters.reviewOnly || (entry.recipe.review_notes || []).length > 0)
    ).map(entry => entry.recipe);
    const direction = filters.sort === "za" ? -1 : 1;
    return result.sort((a, b) => direction * (
      a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })
      || a.id.localeCompare(b.id)));
  }
  const api = { normalize, ingredientTerms, validateCollection, buildIndex, search };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SavoySearch = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
