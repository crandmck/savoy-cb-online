const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { ingredientGroups } = require("./ingredients.js");

test("configured categories, entry order and exact values/labels are preserved", () => {
  const data = {
    new_category: [{ value: "crème", label: "Crème <not HTML>" }, { value: "gin", label: "GIN" }],
    "citrus-fruit": [{ value: "lime", label: "Lime" }],
  };
  const before = JSON.stringify(data);
  assert.deepEqual(ingredientGroups(data), [
    { label: "New category", entries: data.new_category },
    { label: "Citrus fruit", entries: data["citrus-fruit"] },
  ]);
  assert.equal(JSON.stringify(data), before);
});

test("empty groups and an empty configuration are valid, without invented entries", () => {
  assert.deepEqual(ingredientGroups({ liqueurs: [], mixers: [] }), [
    { label: "Liqueurs", entries: [] }, { label: "Mixers", entries: [] },
  ]);
  assert.deepEqual(ingredientGroups({}), []);
});

test("invalid configuration fails explicitly, including duplicates across categories", () => {
  for (const data of [null, [], "gin", { spirits: {} }, { "___": [] },
    { spirits: [null] }, { spirits: [{ value: "gin" }] },
    { spirits: [{ value: " ", label: "Gin" }] },
    { spirits: [{ value: "gin", label: "" }] }]) {
    assert.throws(() => ingredientGroups(data), Error);
  }
  assert.throws(() => ingredientGroups({
    first: [{ value: "Crème", label: "One" }],
    second: [{ value: " creme ", label: "Two" }],
  }), /Duplicate ingredient/);
});

test("actual adjacent config exposes every entry once in JSON category order", () => {
  const data = JSON.parse(readFileSync(join(__dirname, "ingredients.json"), "utf8"));
  const groups = ingredientGroups(data);
  assert.equal(groups.length, Object.keys(data).length);
  assert.deepEqual(groups.flatMap(group => group.entries), Object.values(data).flat());
});
