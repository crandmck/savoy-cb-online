# The Savoy Cocktail Book Online

This site was inspired by the defunct [Savoy Stomp](http://savoystomp.flannestad.com/index.html) blog by Erik Ellestad, in which he attempted to create and drink all the recipes in the seminal Savoy Cocktail Book.

It's intended to be a more user-friendly version than the book, and is implemented as a  client-only HTML, CSS and JavaScript recipe explorer using `recipes.json` and `ingredients.json` data files. It does not require any build, framework, package installation, API, or backend.

References:

- [The Savoy Cocktail Book facimile edition online](https://euvs-vintage-cocktail-books.cld.bz/1930-The-Savoy-Cocktail-Book)
- [The 1930 Savoy Cocktail Book Database](https://savoycocktaildatabase.com/) - A similar project

## Open it

**Double-click `index.html`**, then use **Choose recipe JSON** to select the
`recipes.json` in this folder. Browsers block automatic adjacent-file
fetching on `file://`; the picker reads your file locally without uploading it.
Then use **Choose ingredients JSON** in the filters to select `ingredients.json`
for categorized ingredient buttons. These files are selected separately; name
and letter searches work even without the ingredient-button file.

For automatic loading, serve this directory with any static web server:

```sh
cd /Users/randmckinney/work/open-source/crandmck/savoy-cb-online
python3 -m http.server 8765 --bind 127.0.0.1
```

Open <http://127.0.0.1:8765>. This command only serves static files; the application
logic runs entirely in your browser. Stop the server with Ctrl+C.
You can also deploy the folder unchanged to any static website host.

## Information pages

The About, Unusual Ingredients, and Measurements pages are authored in
`pages/*.md`; their generated HTML files are kept beside `index.html` for
ordinary static hosting. To regenerate them after editing the Markdown, run this command (requires Pandoc):

```
python3 pages/build.py
```

## Search

- Use the **A-Z index** above the explorer to show names starting with a letter
  and jump to the results. Accented initials match their unaccented letters.
  The selected letter combines with the other filters; **All names** clears only
  the letter, while **Reset all** clears every filter. All 26 letters remain
  available even when no recipes match. Names beginning with numbers or
  punctuation are available under **All names**.
- Search by name, select ingredient buttons, or combine both. Names match every
  space-separated word. Selecting Gin, Lemon and Bitters requires all three,
  even when they appear in different ingredient entries.
- Matches are case- and accent-insensitive substrings; `creme` matches `crème`.
  Ingredient search includes raw text and source-author measures/substitutions.
  It does not infer ingredient synonyms or claim a drink is makeable from only
  your list. Garnishes mentioned only in instructions are not ingredient matches.
- Ingredient buttons toggle filters; selected buttons show a minus sign and
  active ingredient tags appear above the results. **Reset all** clears all filters and
  sorting. All recipe types are visible by default.
- Quick buttons load from adjacent `ingredients.json`, grouped in its top-level
  property order. Each property contains an array of `{"value":"gin","label":"Gin"}`
  entries: `value` is the ingredient search term; `label` is the displayed text.
  Category names turn underscores/hyphens into spaces. Empty arrays display
  "No ingredients listed." Search values must be nonempty and unique across
  groups (ignoring accents/case/whitespace); labels must be nonempty strings.
  Loading or validation errors appear beside **Retry ingredients** and the local
  picker without blocking recipe search. Invalid replacements preserve the
  previously loaded groups.
- Open a recipe for original measures, author annotations, preparation and
  source links. **Escape** closes the dialog.
- **Show more recipes** loads another 24 records without another network request.

## Read before mixing

The supplied collection includes adaptations and ingredient preparations, not
only verified original Savoy Cocktail Book recipes. It does not claim exhaustive
extraction. The app preserves the remaining source content; it does not invent
missing instructions or convert measures.
Fractions without units are proportions, not ounces. Parenthetical measures
may describe a different serving size or ingredient ratio.

Each recipe has one `preparation` text string, displayed in a single
**Preparation** section with its paragraph breaks preserved. It combines the
earlier summary and source directions without repeating covered steps.
Distinct methods and source/summary conflicts are identified within the text.
An empty string means no directions are available; the app displays an explicit
incomplete-recipe message rather than inventing instructions.

Historical recipes are not modern safety-vetted instructions. Some involve raw
eggs, unusual botanicals or obsolete methods. Review the original sources and
warnings before preparing or publishing recipes.

Source content is rendered as text, not HTML. External source links accept only
HTTP/HTTPS and open in a separate tab. There are no external scripts, fonts,
analytics or image requests. Only original-source links leave the app.

## Checks

With Node.js 18+:

```sh
node --test search.test.cjs ingredients.test.cjs
```

Tests use the actual adjacent dataset and check name/ingredient combinations,
multiple ingredients, accents, numbered variants, sorting, reset semantics,
alphabet initials, type filtering, preparation-string validation, and malformed input. No test
dependencies are required. Ingredient checks cover dynamic category order/labels,
empty groups, invalid configuration and duplicate search values.

The app reads the JSON files without modifying them.

## Missing recipes

- Ethel Cocktail https://savoycocktaildatabase.com/cocktails/ethel-cocktail/
- Gun Cotton https://savoycocktaildatabase.com/cocktails/gun-cotton/
