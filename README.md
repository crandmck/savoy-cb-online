# The Savoy Cabinet

A client-only HTML, CSS and JavaScript recipe explorer using the adjacent
`savoy-recipes.json`. No build, framework, package installation, API, or backend.

## Open it

**Double-click `index.html`**, then use **Choose recipe JSON** to select the
`savoy-recipes.json` in this folder. Browsers block automatic adjacent-file
fetching on `file://`; the picker reads your file locally without uploading it.

For automatic loading, serve this directory with any static web server:

```sh
cd /Users/randmckinney/Desktop/misc/savoy-cocktails
python3 -m http.server 8765 --bind 127.0.0.1
```

Open <http://127.0.0.1:8765>. This command only serves static files; the application
logic runs entirely in your browser. Stop the server with Ctrl+C.
You can also deploy the folder unchanged to any static website host.

## Search

- Use the **A-Z index** above the explorer to show names starting with a letter
  and jump to the results. Accented initials match their unaccented letters.
  The selected letter combines with the other filters; **All names** clears only
  the letter, while **Reset all** clears every filter. All 26 letters remain
  available even when no recipes match. Names beginning with numbers or
  punctuation are available under **All names**.
- Search by name, ingredients, or both. Names match every space-separated word.
- Separate ingredients with commas or newlines: `gin, lemon, bitters` requires
  all three, even when they appear in different ingredient entries.
- Matches are case- and accent-insensitive substrings; `creme` matches `crème`.
  Ingredient search includes raw text and source-author measures/substitutions.
  It does not infer ingredient synonyms or claim a drink is makeable from only
  your list. Garnishes mentioned only in instructions are not ingredient matches.
- Quick ingredient buttons toggle filters. **Reset all** clears all filters and
  sorting. All recipe types and review states are visible by default.
- Open a recipe for original measures, author annotations, preparation, review
  notes, and source links. **Escape** closes the dialog.
- **Show more recipes** loads another 24 records without another network request.

## Read before mixing

The supplied collection includes adaptations and ingredient preparations, not
only verified original Savoy Cocktail Book recipes. It does not claim exhaustive
extraction. The app preserves its source caveats and displays review warnings
before instructions; it does not invent missing instructions or convert measures.
Fractions without units are proportions, not ounces. Parenthetical measures
may describe a different serving size or ingredient ratio.

Historical recipes are not modern safety-vetted instructions. Some involve raw
eggs, unusual botanicals or obsolete methods. Review the original sources and
warnings before preparing or publishing recipes.

Source content is rendered as text, not HTML. External source links accept only
HTTP/HTTPS and open in a separate tab. There are no external scripts, fonts,
analytics or image requests. Only original-source links leave the app.

## Checks

With Node.js 18+:

```sh
node --test search.test.cjs
```

Tests use the actual adjacent dataset and check name/ingredient combinations,
multiple ingredients, accents, numbered variants, sorting, reset semantics,
alphabet initials, review/type filtering, and malformed input. No test
dependencies are required.

`savoy-recipes.json` is the user's original data file and is not modified.
