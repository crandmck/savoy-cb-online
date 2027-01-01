(function (root) {
  "use strict";
  const { normalize } = typeof module !== "undefined" && module.exports
    ? require("./search.js") : root.SavoySearch;

  const anchors = new Map([
    ["abricotine", "abricotine"],
    ["absinthe bitters", "absinthe-bitters"],
    ["amer picon", "amer-picon"],
    ["anis del oso", "anís-del-oso"],
    ["anisette", "anisette"],
    ["batavia arrack", "batavia-arrack"],
    ["byrrh", "byrrh"],
    ["caperitif", "caperitif"],
    ["castor sugar", "castor-sugar"],
    ["charbreaux", "charbreaux"],
    ["creme de cassis", "crème-de-cassis"],
    ["creme de noyau", "crème-de-noyau"],
    ["creme yvette", "crème-yvette"],
    ["east india punch", "east-india-punch"],
    ["eau de vie de danzig (goldwasser)", "eau-de-vie-de-danzig-goldwasser"],
    ["forbidden fruit liqueur", "forbidden-fruit-liqueur"],
    ["gomme syrup", "gomme-syrup"],
    ["groseille syrup", "groseille-syrup"],
    ["hercules", "hercules"],
    ["kina lillet", "kina-lillet"],
    ["kola tonic", "kola-tonic"],
    ["kummel", "kümmel"],
    ["russians kummel", "kümmel"],
    ["oxygenee cusenier", "oxygénée-cusenier"],
    ["parfait amour", "parfait-amour"],
    ["pimento dram", "pimento-dram"],
    ["plymouth gin", "plymouth-gin"],
    ["pricota", "pricota"],
    ["quinquina", "quinquina"],
    ["santa cruz rum", "santa-cruz-rum"],
    ["secrestat bitter", "secrestat-bitter"],
    ["sirop-de-citron", "sirop-de-citron"],
    ["swedish punch", "swedish-punch-punsch"],
    ["swedish punch (punsch)", "swedish-punch-punsch"],
    ["syphon", "syphon"],
  ]);

  function unusualIngredientHref(value) {
    const anchor = anchors.get(normalize(value));
    return anchor ? `./unusual-ingredients.html#${encodeURIComponent(anchor)}` : null;
  }

  const api = { unusualIngredientHref };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SavoyUnusualIngredientLinks = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
