(function () {
  "use strict";
  const { normalize, ingredientTerms, validateCollection, buildIndex, search } = window.SavoySearch;
  const { ingredientGroups } = window.SavoyIngredients;
  const { unusualIngredientHref } = window.SavoyUnusualIngredientLinks;
  const $ = id => document.getElementById(id);
  const pageSize = 105;
  let collection = null;
  let drinkCollection = null;
  let preparationCollection = null;
  let index = [];
  let matches = [];
  let shown = pageSize;
  let loadVersion = 0;
  let lastOpener = null;
  let selectedLetter = "";
  let selectedIngredients = [];
  let selectedType = "drink";
  let resultLayout = "expanded";
  let ingredientLoadVersion = 0;
  let ingredientConfigLoaded = false;
  let activeRecipeId = null;
  let recipeHistoryEntry = false;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function strings(value) {
    return Array.isArray(value) ? value.filter(item => typeof item === "string" && item.trim()) : [];
  }
  function safeLink(value, label) {
    try {
      const url = new URL(value);
      if (!["http:", "https:"].includes(url.protocol)) return null;
      const link = element("a", "", label);
      link.href = url.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      return link;
    } catch {
      return null; // Invalid source URLs are explicitly reported by the caller.
    }
  }
  function list(parent, values, ordered = false) {
    const node = element(ordered ? "ol" : "ul");
    values.forEach(text => node.append(element("li", "", text)));
    parent.append(node);
  }
  function filters() {
    return { name: $("name-search").value, ingredients: selectedIngredients.join(", "),
      letter: selectedLetter, type: selectedType };
  }
  function reset() {
    $("search-form").reset();
    selectedLetter = "";
    selectedIngredients = [];
    selectedType = "drink";
    update();
  }
  function recipeLink(recipe) {
    const link = element("a", "open-recipe", recipe.name);
    const url = new URL(location.href);
    url.searchParams.set("recipe", recipe.id);
    link.href = url.href;
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigateToRecipe(recipe, link);
    });
    return link;
  }
  function syncIngredientChips() {
    const terms = selectedIngredients;
    $("ingredient-chips").querySelectorAll("[data-ingredient]").forEach(button => {
      const active = terms.includes(normalize(button.dataset.ingredient));
      button.setAttribute("aria-pressed", String(active));
      button.querySelector("span").textContent = active ? "\u2212" : "+";
    });
  }
  function update() {
    syncIngredientChips();
    if (!collection) return;
    matches = search(index, filters());
    shown = pageSize;
    const terms = selectedIngredients;
    const tags = [];
    if (selectedLetter) tags.push(`Starts with: ${selectedLetter}`);
    document.querySelectorAll("[data-letter]").forEach(link => {
      if (link.dataset.letter === selectedLetter) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-recipe-type]").forEach(link => {
      if (link.dataset.recipeType === selectedType) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const typeLabel = selectedType === "ingredient_preparation" ? "Ingredient preparations" : "Recipes";
    $("results-heading").textContent = selectedLetter ? `Drinks that start with ${selectedLetter}` : typeLabel;
    if ($("name-search").value.trim()) tags.push(`Name: ${$("name-search").value.trim()}`);
    terms.forEach(term => tags.push(`Ingredient: ${term}`));
    tags.push(typeLabel);
    //$("active-filters").replaceChildren(...tags.map(tag => element("span", "", tag)));
    //$("active-filters").hidden = !tags.length;
    //$("result-count").textContent = `${matches.length.toLocaleString()} of ${index.length.toLocaleString()} recipes & preparations${tags.length ? " match your search" : " to explore"}`;
    renderCards();
  }
  function renderCards() {
    const grid = $("recipe-grid");
    grid.classList.toggle("compact", resultLayout === "compact");
    const start = grid.children.length;
    const fragment = document.createDocumentFragment();
    // A changed result set starts fresh; "show more" preserves existing buttons and focus.
    if (shown === pageSize) grid.replaceChildren();
    const offset = shown === pageSize ? 0 : start;
    matches.slice(offset, shown).forEach(recipe => {
      if (resultLayout === "compact") {
        fragment.append(recipeLink(recipe));
        return;
      }
      const card = element("article", "recipe-card");
      card.append(element("div", "card-cap"));
      const body = element("div", "card-body");
      const meta = element("div", "card-meta");

      const heading = element("h3");
      heading.append(recipeLink(recipe));
      const ingredientNames = recipe.ingredients.map(item => item.ingredient || item.original_text);
      const preview = ingredientNames.slice(0, 4).join(" \u00b7 ") + (ingredientNames.length > 4 ? " \u00b7 \u2026" : "");
      body.append(meta, heading, element("p", "card-ingredients", preview));
      const bottom = element("div", "card-bottom");
      bottom.append(element("span", "", `${recipe.ingredients.length} ingredient ${recipe.ingredients.length === 1 ? "entry" : "entries"}`),
        element("span", "view-recipe", "View recipe \u2197"));
      body.append(bottom);
      card.append(body);
      fragment.append(card);
    });
    grid.append(fragment);
    $("empty-state").hidden = matches.length > 0;
    $("show-more").hidden = matches.length <= shown;
    $("shown-count").textContent = matches.length ? `Showing ${Math.min(shown, matches.length)} of ${matches.length.toLocaleString()}` : "";
  }
  function openRecipe(recipe, opener) {
    if (opener) lastOpener = opener;
    activeRecipeId = recipe.id;
    $("recipe-link-status").hidden = true;
    $("copy-link-status").hidden = true;
    $("copy-link-status").textContent = "";
    const content = $("recipe-content");
    content.replaceChildren();
    $("recipe-title").textContent = recipe.name;
    if (recipe.yield_text) content.append(element("p", "detail-meta", String(recipe.yield_text)));
    //content.append(element("h3", "", "Ingredients"));
    const ingredients = element("ul", "ingredient-list");
    recipe.ingredients.forEach(item => {
      const row = element("li");
      const ingredientText = item.original_text || item.ingredient;
      const ingredientLink = unusualIngredientHref(item.ingredient);
      const original = element("span", "ingredient-original");
      if (ingredientLink) {
        const link = element("a", "unusual-ingredient-link", ingredientText);
        link.href = ingredientLink;
        original.append(link);
      } else {
        original.textContent = ingredientText;
      }
      row.append(original);
      const annotations = strings(item.annotations);
      // Add annotations if they exist
      if (annotations.length) row.append(element("span", "annotation", `${annotations.join("; ")}`));
      if (item.origin === "author_parenthetical_addition") row.append(element("span", "annotation", "Not part of the original Savoy formula."));
      ingredients.append(row);
    });
    content.append(ingredients);
    //content.append(element("p", "measure-note", "Fractions without a unit are proportions, not ounces. Parenthetical measures can change the recipe's scale or ratio; they are not conversions."));
    content.append(element("h3", "", "Preparation"));
    content.append(element("p", "preparation-text", recipe.preparation.trim() ? recipe.preparation
      : ""));
    const urls = [...new Set([...strings(recipe.source_urls), ...(typeof recipe.source_url === "string" ? [recipe.source_url] : [])])];
    const links = element("div", "source-links");
    let validLinks = 0;
    urls.forEach((url, i) => {
      const link = safeLink(url, urls.length > 1 ? `Original source ${i + 1} \u2197` : "Reference \u2197");
      if (link) { links.append(link); validLinks++; }
      else links.append(element("span", "source-info", "A source URL is invalid or uses an unsupported protocol."));
    });
    if (!urls.length) links.append(element("span", "source-info", "No source URL supplied."));
    content.append(links);
    content.append(element("p", "source-info", `Record: ${recipe.id}`));
    if (!$("recipe-dialog").open) $("recipe-dialog").showModal();
  }
  async function copyRecipeLink() {
    const status = $("copy-link-status");
    if (!activeRecipeId) {
      status.textContent = "Open a recipe before copying its link.";
      status.hidden = false;
      return;
    }
    if (!navigator.clipboard?.writeText) {
      status.textContent = "Clipboard access is unavailable. Copy the URL from your browser's address bar.";
      status.hidden = false;
      return;
    }
    const url = new URL(location.href);
    url.searchParams.set("recipe", activeRecipeId);
    url.hash = "";
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = "Recipe link copied to clipboard.";
    } catch (error) {
      status.textContent = `Could not copy the recipe link. ${error.message || "Clipboard access was denied."}`;
    }
    status.hidden = false;
  }
  function navigateToRecipe(recipe, opener) {
    const url = new URL(location.href);
    if (url.searchParams.get("recipe") !== recipe.id) {
      url.searchParams.set("recipe", recipe.id);
      const state = history.state && typeof history.state === "object" ? history.state : {};
      history.pushState({ ...state, savoyRecipe: recipe.id }, "", url);
      recipeHistoryEntry = true;
    } else {
      recipeHistoryEntry = history.state?.savoyRecipe === recipe.id;
    }
    openRecipe(recipe, opener);
  }
  function syncRecipeFromLocation() {
    const recipeId = new URL(location.href).searchParams.get("recipe");
    const dialog = $("recipe-dialog");
    const linkStatus = $("recipe-link-status");
    if (!recipeId) {
      recipeHistoryEntry = false;
      if (activeRecipeId) {
        activeRecipeId = null;
        if (dialog.open) dialog.close();
      }
      linkStatus.hidden = true;
      return;
    }
    const recipe = collection?.recipes.find(item => item.id === recipeId);
    if (!recipe) {
      recipeHistoryEntry = false;
      if (activeRecipeId) {
        activeRecipeId = null;
        if (dialog.open) dialog.close();
      }
      linkStatus.textContent = `No recipe with ID "${recipeId}" was found in the loaded collection.`;
      linkStatus.hidden = false;
      return;
    }
    linkStatus.hidden = true;
    recipeHistoryEntry = history.state?.savoyRecipe === recipeId;
    if (activeRecipeId !== recipeId || !dialog.open) openRecipe(recipe, null);
  }
  function handleRecipeDialogClose() {
    const closedRecipeId = activeRecipeId;
    activeRecipeId = null;
    lastOpener?.focus();
    lastOpener = null;

    const url = new URL(location.href);
    if (recipeHistoryEntry && url.searchParams.get("recipe") === closedRecipeId) {
      recipeHistoryEntry = false;
      history.back();
      return;
    }
    recipeHistoryEntry = false;
    if (url.searchParams.has("recipe")) {
      url.searchParams.delete("recipe");
      history.replaceState(history.state, "", url);
    }
  }
  function populateAbout() {
    const content = $("about-content");
    content.replaceChildren();
    if (!collection) {
      content.append(element("p", "", "Choose recipes.json and ingr-prep.json to read the collection. No data leaves your browser."));
      return;
    }
    content.append(element("p", "", "Recipes from the Savoy Cocktail Book."));
    const facts = element("div", "about-facts");
    const fact = element("p", "", "recipe & formula records");
    fact.prepend(element("strong", "", collection.recipes.length.toLocaleString()));
    facts.append(fact);
    content.append(facts);
    //if (coverage.complete_recipe_extraction_claimed === false) content.append(element("p", "historical-note", "The collection does not claim exhaustive recipe extraction. Unavailable or unresolved source pages are accounted for in the JSON's sources array."));
    //list(content, strings(collection.notes));
    //content.append(element("p", "measure-note", "Searches and local file loading happen entirely in this browser. No accounts, tracking, remote scripts or build system are used."));
  }
  function status(title, message, retry = false) {
    $("load-status").hidden = false;
    $("load-title").textContent = title;
    $("load-message").textContent = message;
    $("retry-button").hidden = !retry;
  }
  function accept(data) {
    validateCollection(data);
    drinkCollection = data;
    refreshCollection();
  }
  function acceptPreparations(data) {
    validateCollection(data);
    preparationCollection = data;
    refreshCollection();
  }
  function refreshCollection() {
    if (!drinkCollection) return;
    const preparationRecipes = preparationCollection ? preparationCollection.recipes : [];
    collection = {
      ...drinkCollection,
      recipes: [...drinkCollection.recipes, ...preparationRecipes]
    };
    index = [
      ...buildIndex(drinkCollection.recipes, "drink"),
      ...buildIndex(preparationRecipes, "ingredient_preparation")
    ];
    $("load-status").hidden = true;
    $("explorer").hidden = false;
    $("alphabet-nav").hidden = false;
    populateAbout();
    reset();
    syncRecipeFromLocation();
  }
  async function loadAdjacent() {
    const version = ++loadVersion;
    if (location.protocol === "file:") {
      status("One small step to open the cabinet.", "Browsers restrict fetching adjacent JSON files when opening HTML directly. Choose recipes.json and ingr-prep.json below. Everything stays on your device.");
      return;
    }
    status("Opening the cabinet\u2026", "Loading recipes.json and ingr-prep.json.");
    try {
      const [drinkResponse, preparationResponse] = await Promise.all([
        fetch("./recipes.json"),
        fetch("./ingr-prep.json")
      ]);
      if (!drinkResponse.ok) throw new Error(`HTTP ${drinkResponse.status}: could not fetch recipes.json.`);
      if (!preparationResponse.ok) throw new Error(`HTTP ${preparationResponse.status}: could not fetch ingr-prep.json.`);
      const [drinkData, preparationData] = await Promise.all([
        drinkResponse.json(),
        preparationResponse.json()
      ]);
      if (version === loadVersion) {
        accept(drinkData);
        acceptPreparations(preparationData);
      }
    } catch (error) {
      if (version === loadVersion) status("The collection could not be opened.", `${error.message} Keep recipes.json and ingr-prep.json next to index.html, serve this folder with a static web server, or choose the JSON files below.`, true);
    }
  }
  function ingredientStatus(message, retry = false, busy = false) {
    $("ingredient-status").textContent = message;
    $("ingredient-status").hidden = !message;
    // $("ingredient-retry").hidden = !retry;
    $("ingredient-chips").setAttribute("aria-busy", String(busy));
  }
  function acceptIngredients(data) {
    const groups = ingredientGroups(data);
    const fragment = document.createDocumentFragment();
    groups.forEach(group => {
      const fieldset = element("fieldset", "ingredient-group");
      fieldset.append(element("legend", "", group.label));
      const options = element("div", "ingredient-options");
      group.entries.forEach(entry => {
        const button = element("button", "", entry.label + " ");
        button.type = "button";
        button.dataset.ingredient = entry.value;
        const indicator = element("span", "", "+");
        indicator.setAttribute("aria-hidden", "true");
        button.append(indicator);
        options.append(button);
      });
      if (!group.entries.length) options.append(element("p", "ingredient-empty", "No ingredients listed."));
      fieldset.append(options);
      fragment.append(fieldset);
    });
    $("ingredient-chips").replaceChildren(fragment);
    ingredientConfigLoaded = true;
    syncIngredientChips();
    ingredientStatus(groups.length ? "" : "No ingredient groups configured. You can still search by name or letter.");
  }
  function ingredientError(error) {
    ingredientStatus(`Ingredient filters could not be loaded. ${error.message} Choose ingredients.json or retry. You can still search by name or letter.${ingredientConfigLoaded ? " Your previous ingredient groups remain available." : ""}`, true);
  }
  async function loadIngredients() {
    const version = ++ingredientLoadVersion;
    if (location.protocol === "file:") {
      ingredientStatus("To load ingredient filters, choose ingredients.json from this folder. Browsers block adjacent-file loading here; name and letter searches still work.");
      return;
    }
    ingredientStatus("Loading ingredient filters...", false, true);
    try {
      const response = await fetch("./ingredients.json");
      if (!response.ok) throw new Error(`HTTP ${response.status}: could not fetch ingredients.json.`);
      const data = await response.json();
      if (version === ingredientLoadVersion) acceptIngredients(data);
    } catch (error) {
      if (version === ingredientLoadVersion) ingredientError(error);
    }
  }
  $("search-form").addEventListener("submit", event => event.preventDefault());
  $("name-search").addEventListener("input", update);
  $("result-layout").addEventListener("change", () => {
    resultLayout = $("result-layout").value;
    update();
  });
  document.querySelectorAll("[data-recipe-type]").forEach(link => link.addEventListener("click", () => {
    selectedType = link.dataset.recipeType;
    update();
  }));
  ["reset-button", "empty-reset"].forEach(id => $(id).addEventListener("click", reset));
  document.querySelectorAll("[data-letter]").forEach(link => link.addEventListener("click", () => {
    selectedLetter = link.dataset.letter;
    update();
    $("results-heading").focus();
  }));
  $("ingredient-chips").addEventListener("click", event => {
    const button = event.target.closest("button[data-ingredient]");
    if (!button || !$("ingredient-chips").contains(button)) return;
    const ingredient = normalize(button.dataset.ingredient);
    const terms = selectedIngredients;
    selectedIngredients = ingredientTerms((terms.includes(ingredient) ? terms.filter(term => term !== ingredient) : [...terms, ingredient]).join(", "));
    update();
  });
  // $("ingredient-retry").addEventListener("click", loadIngredients);
  /* $("ingredient-file-input").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    const version = ++ingredientLoadVersion;
    ingredientStatus(`Reading ${file.name} locally...`, false, true);
    try {
      const text = await file.text();
      if (version === ingredientLoadVersion) acceptIngredients(JSON.parse(text));
    } catch (error) {
      if (version === ingredientLoadVersion) ingredientError(error);
    } finally {
      event.target.value = "";
    }
  }); */
  $("show-more").addEventListener("click", () => { shown += pageSize; renderCards(); });
  //$("about-button").addEventListener("click", () => { populateAbout(); $("about-dialog").showModal(); });
  $("copy-recipe-link").addEventListener("click", copyRecipeLink);
  $("close-recipe").addEventListener("click", () => $("recipe-dialog").close());
  $("close-about").addEventListener("click", () => $("about-dialog").close());
  $("recipe-dialog").addEventListener("close", handleRecipeDialogClose);
  window.addEventListener("popstate", syncRecipeFromLocation);
  ["recipe-dialog", "about-dialog"].forEach(id => $(id).addEventListener("click", event => {
    if (event.target !== $(id)) return;
    const bounds = $(id).getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) $(id).close();
  }));
  //$("replace-button").addEventListener("click", () => $("file-input").click());
  $("retry-button").addEventListener("click", loadAdjacent);
  $("file-input").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    const version = ++loadVersion;
    status("Reading your collection\u2026", `Opening ${file.name} locally.`);
    try {
      const text = await file.text();
      if (version === loadVersion) accept(JSON.parse(text));
    } catch (error) {
      if (version === loadVersion) status("That JSON could not be loaded.", `${error.message} Choose a valid Savoy collection JSON.${collection ? " Your previous collection remains available below." : ""}`);
    } finally {
      event.target.value = "";
    }
  });
  $("preparation-file-input").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    const version = ++loadVersion;
    status("Reading ingredient preparations\u2026", `Opening ${file.name} locally.`);
    try {
      const text = await file.text();
      if (version === loadVersion) acceptPreparations(JSON.parse(text));
    } catch (error) {
      if (version === loadVersion) status("That JSON could not be loaded.", `${error.message} Choose a valid ingredient preparations JSON.${collection ? " Your previous collection remains available below." : ""}`);
    } finally {
      event.target.value = "";
    }
  });
  loadAdjacent();
  loadIngredients();
})();
