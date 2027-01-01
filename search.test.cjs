const assert = require("node:assert/strict");
const { test } = require("node:test");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { normalize, ingredientTerms, validateCollection, buildIndex, search } = require("./search.js");
const { unusualIngredientHref } = require("./unusual-ingredient-links.js");
const drinkData = JSON.parse(readFileSync(join(__dirname, "recipes.json"), "utf8"));
const preparations = JSON.parse(readFileSync(join(__dirname, "ingr-prep.json"), "utf8"));
const data = validateCollection({
  ...drinkData,
  recipes: [...drinkData.recipes, ...preparations.recipes],
});
const index = [
  ...buildIndex(drinkData.recipes, "drink"),
  ...buildIndex(preparations.recipes, "ingredient_preparation"),
];
const unusualIngredientsHtml = readFileSync(join(__dirname, "unusual-ingredients.html"), "utf8");
const unusualIngredientAnchors = new Set(
  [...unusualIngredientsHtml.matchAll(/<h[1-6] id="([^"]+)"/g)].map(match => match[1])
);

test("all supplied records remain available, including preparations", () => {
  const all = search(index);
  assert.equal(all.length, data.recipes.length);
  assert.equal(search(index, { type: "ingredient_preparation" }).length, preparations.recipes.length);
  assert.ok(all.every(recipe => !Object.hasOwn(recipe, "review_notes")));
  assert.ok(all.every(recipe => !Object.hasOwn(recipe, "preparation_alternatives")));
  assert.ok(all.every(recipe => typeof recipe.preparation === "string"));
  assert.ok(all.every(recipe => !Object.hasOwn(recipe, "preparation_source_text")));
  assert.ok(!Object.hasOwn(data.coverage, "recipes_with_review_notes"));
});
test("redundant raw ingredient text is omitted while annotations remain separate", () => {
  for (const collection of [data, preparations]) {
    for (const recipe of collection.recipes) {
      for (const item of recipe.ingredients) {
        assert.ok(!Object.hasOwn(item, "raw"), `${recipe.name} should omit raw`);
      }
    }
  }

  const appleJack = data.recipes.find(recipe => recipe.name === "Apple Jack Rabbit Cocktail, The");
  const orange = appleJack.ingredients.find(item => item.original_text === "the juice of 1 orange");
  assert.deepEqual(orange.annotations, ["1 oz fresh orange juice"]);

  const ingredients = [...data.recipes, ...preparations.recipes].flatMap(recipe => recipe.ingredients);
  const ingredientText = ingredients.flatMap(item =>
    [item.ingredient, item.original_text, ...(item.annotations || [])]).join("\n");
  for (const name of ["gin", "bourbon"]) {
    assert.match(ingredientText, new RegExp(`\\b${name}\\b`));
    assert.doesNotMatch(ingredientText, new RegExp(`\\b${name[0].toUpperCase()}${name.slice(1)}\\b`));
  }
  for (const name of ["Champagne", "Curaçao", "Calvados"]) assert.match(ingredientText, new RegExp(`\\b${name}\\b`));
  const abbey = data.recipes.find(recipe => recipe.name === "Abbey Cocktail");
  assert.deepEqual(abbey.ingredients[0].annotations, ["1 1/2 oz Beefeater's gin"]);
});
test("Cubano Cocktail preserves its supplied ingredients", () => {
  const recipe = data.recipes.find(item => item.name === "Cubano Cocktail");
  assert.ok(recipe);
  assert.ok(search(index, { type: "drink" }).some(item => item.id === recipe.id));
  assert.deepEqual(recipe.ingredients.map(item => item.original_text), [
    "1/2 gin",
    "1/2 vermouth",
    "4 drops kummel",
    "4 drops Charbreaux",
    "2 drops pineapple syrup",
  ]);
});
test("unusual ingredient links resolve to existing page anchors", () => {
  assert.equal(unusualIngredientHref("Kummel"), "./unusual-ingredients.html#k%C3%BCmmel");
  assert.equal(unusualIngredientHref("Russians Kummel"), "./unusual-ingredients.html#k%C3%BCmmel");
  assert.equal(unusualIngredientHref("Creme de Cassis"), "./unusual-ingredients.html#cr%C3%A8me-de-cassis");
  assert.equal(unusualIngredientHref("ordinary gin"), null);

  let linkedIngredients = 0;
  for (const recipe of data.recipes) {
    for (const item of recipe.ingredients) {
      const href = unusualIngredientHref(item.ingredient);
      if (!href) continue;
      linkedIngredients++;
      const anchor = decodeURIComponent(href.slice(href.indexOf("#") + 1));
      assert.ok(unusualIngredientAnchors.has(anchor), `${recipe.name}: missing unusual ingredient anchor ${anchor}`);
    }
  }
  assert.ok(linkedIngredients > 0);
});
test("names match case-insensitively with every word, including numbered variants", () => {
  assert.ok(search(index, { name: "hAnKy pAnKy" }).some(recipe => recipe.name.includes("Hanky Panky")));
  const alexanders = search(index, { name: "Alexander Cocktail" });
  assert.ok(alexanders.some(recipe => recipe.name.includes("No. 1")));
  assert.ok(alexanders.some(recipe => recipe.name.includes("No. 2")));
  assert.ok(search(index, { name: "abbey" }).some(recipe => recipe.name === "Abbey Cocktail"));
});
test("comma-separated ingredients require ALL terms and combine with name filtering", () => {
  const result = search(index, { ingredients: "gin, lemon, bitters" });
  assert.ok(result.length > 0);
  assert.ok(result.length < search(index, { ingredients: "gin" }).length);
  for (const recipe of result) {
    const entry = index.find(item => item.recipe.id === recipe.id);
    for (const term of ["gin", "lemon", "bitters"]) assert.ok(entry.ingredients.includes(term));
  }
  const combined = search(index, { name: "alabama", ingredients: "gin, lemon" });
  assert.equal(combined.length, 1);
  assert.equal(combined[0].name, "Alabama Fizz");
  assert.deepEqual(search(index, { name: "alabama", ingredients: "gin, chocolate" }), []);
});
test("accents, whitespace, duplicate terms and source-author substitutions are searchable", () => {
  assert.equal(normalize("  CRÈME   de CACAO "), "creme de cacao");
  assert.deepEqual(ingredientTerms("gin,\n lemon, GIN, "), ["gin", "lemon"]);
  const plain = search(index, { ingredients: "creme de cacao" }).map(recipe => recipe.id);
  assert.ok(plain.length > 0);
  assert.deepEqual(search(index, { ingredients: "CRÈME DE CACAO" }).map(recipe => recipe.id), plain);
  assert.ok(search(index, { ingredients: "beefeater" }).some(recipe => recipe.name === "Abbey Cocktail"));
});
test("multiword ingredient slugs match recipe ingredient names", () => {
  for (const ingredient of ["rye_whisky", "triple_sec", "grand_marnier", "creme_de_cacao",
    "creme_de_violette", "creme_de_menthe", "swedish_punch", "cherry_brandy",
    "ginger_beer", "vermouth_italian", "vermouth_french", "orange_bitters"]) {
    assert.ok(search(index, { ingredients: ingredient }).length > 0, `${ingredient} should match recipes`);
  }
});
test("Orange juice searches do not match Orange bitters alone", () => {
  const ingredientConfig = JSON.parse(readFileSync(join(__dirname, "ingredients.json"), "utf8"));
  const orangeJuiceValue = ingredientConfig.citrus.find(entry => entry.label === "Orange juice").value;
  assert.equal(orangeJuiceValue, "orange juice");
  const orangeJuice = search(index, { ingredients: orangeJuiceValue });
  const orangeJuiceIds = new Set(orangeJuice.map(recipe => recipe.id));
  assert.ok(orangeJuice.length > 0);
  for (const recipe of orangeJuice) {
    assert.ok(recipe.ingredients.some(item => normalize([
      item.ingredient, item.original_text, ...(item.annotations || [])
    ].filter(Boolean).join(" ")).includes("orange juice")));
  }
  for (const recipe of search(index, { ingredients: "orange bitters" })) {
    if (recipe.ingredients.some(item => normalize([
      item.ingredient, item.original_text, ...(item.annotations || [])
    ].filter(Boolean).join(" ")).includes("orange bitters"))
        && !recipe.ingredients.some(item => normalize([
          item.ingredient, item.original_text, ...(item.annotations || [])
        ].filter(Boolean).join(" ")).includes("orange juice"))) {
      assert.ok(!orangeJuiceIds.has(recipe.id));
    }
  }
});
test("results always sort A-Z and no-results is an empty array", () => {
  search(index, { name: "missing cocktail xyz" });
  const all = search(index, { name: "", ingredients: "", type: "all" });
  assert.equal(all.length, index.length);
  const expected = [...all].sort((a, b) =>
    a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })
    || a.id.localeCompare(b.id));
  assert.deepEqual(all, expected);
  assert.deepEqual(search(index, { type: "all", sort: "za" }), all);
  assert.deepEqual(search(index, { ingredients: "nonexistentingredientxyz" }), []);
});
test("type filters do not misclassify other records", () => {
  const drinkIds = new Set(drinkData.recipes.map(recipe => recipe.id));
  const preparationIds = new Set(preparations.recipes.map(recipe => recipe.id));
  const drinks = search(index, { type: "drink" });
  const preparationResults = search(index, { type: "ingredient_preparation" });
  assert.equal(drinks.length, drinkIds.size);
  assert.equal(preparationResults.length, preparationIds.size);
  assert.ok(drinks.every(recipe => drinkIds.has(recipe.id)));
  assert.ok(preparationResults.every(recipe => preparationIds.has(recipe.id)));
});
test("malformed collections fail explicitly instead of dropping incomplete records", () => {
  assert.throws(() => validateCollection({}), /recipes array/);
  assert.throws(() => validateCollection({ recipes: [{ name: "Invalid" }] }), /Recipe 1/);
  assert.throws(() => validateCollection({ recipes: [data.recipes[0], data.recipes[0]] }), /Recipe 2/);
  assert.throws(() => validateCollection({
    recipes: [{ ...data.recipes[0], ingredients: [{ raw: "Gin" }] }],
  }), /invalid ingredient/);
  assert.equal(validateCollection(data), data);
});
test("preparation requires one text string and allows explicitly missing directions", () => {
  for (const preparation of [undefined, null, [], ["Shake well."], 42, {}]) {
    assert.throws(() => validateCollection({ recipes: [{ ...data.recipes[0], preparation }] }),
      /preparation as a text string/);
  }
  for (const preparation of ["", "Shake well.\n\nStrain and serve."]) {
    const collection = { recipes: [{ ...data.recipes[0], preparation }] };
    assert.equal(validateCollection(collection), collection);
  }
});
test("alphabet filters match only actual name initials, not contained text", () => {
  const fixtures = buildIndex([
    { ...data.recipes[0], id: "initial-a", name: "Apricot Cocktail" },
    { ...data.recipes[0], id: "contains-a", name: "The Apricot Cocktail" },
    { ...data.recipes[0], id: "initial-b", name: "Berry Cocktail" },
    { ...data.recipes[0], id: "accent-e", name: "  \u00c9clair Cocktail" },
  ]);
  assert.deepEqual(search(fixtures, { letter: "A" }).map(recipe => recipe.id), ["initial-a"]);
  assert.deepEqual(search(fixtures, { letter: "e" }).map(recipe => recipe.id), ["accent-e"]);
  assert.deepEqual(search(fixtures, { letter: "B" }).map(recipe => recipe.id), ["initial-b"]);
  assert.deepEqual(search(fixtures, { letter: "Z" }), []);
  assert.equal(search(fixtures, { letter: "" }).length, fixtures.length);
});
test("alphabet filters combine with existing criteria and can be switched or cleared", () => {
  const a = search(index, { letter: "A" });
  assert.ok(a.length > 24);
  assert.ok(a.every(recipe => normalize(recipe.name).startsWith("a")));
  const combined = search(index, { letter: "A", name: "alabama", ingredients: "gin, lemon" });
  assert.deepEqual(combined.map(recipe => recipe.name), ["Alabama Fizz"]);
  assert.deepEqual(search(index, { letter: "B", name: "alabama" }), []);
  const b = search(index, { letter: "B" });
  assert.ok(b.length > 0);
  assert.ok(b.every(recipe => normalize(recipe.name).startsWith("b")));
  assert.equal(search(index, { letter: "", name: "", ingredients: "", type: "all" }).length, index.length);
});
