#!/usr/bin/env python3
import html
import shutil
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
PAGES = {
    "about": "About",
    "measurements": "Measurements",
    "unusual-ingredients": "Unusual Ingredients",
}


def render_page(slug: str, title: str, markdown: Path, pandoc: str) -> str:
    result = subprocess.run(
        [pandoc, "--from=gfm", "--to=html5", "--wrap=none", str(markdown)],
        check=True,
        capture_output=True,
        text=True,
    )
    navigation = [
        ("index.html", "Recipe explorer"),
        ("about.html", "About"),
        ("unusual-ingredients.html", "Unusual Ingredients"),
        ("measurements.html", "Measurements"),
    ]
    rendered_links = []
    for href, label in navigation:
        current = ' aria-current="page"' if href == f"{slug}.html" else ""
        rendered_links.append(
            f'      <a href="./{href}"{current}>{html.escape(label)}</a>'
        )
    links = "\n".join(rendered_links)
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#183c32">
  <title>{html.escape(title)} | The Savoy Cocktail Book</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23183c32'/%3E%3Cpath d='M15 17h34L32 36zm17 19v13m-10 0h20' fill='none' stroke='%23f5eede' stroke-width='3'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="./styles.css">
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
  <header class="masthead">
    <a class="brand" href="./index.html" aria-label="The Savoy Cabinet home">
      <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true"><path d="M7 9h34L24 28zM24 28v13M14 41h20M12 14h24" /></svg>
      <span>THE SAVOY COCKTAIL BOOK<small>RECIPE EXPLORER</small></span>
    </a>
    <nav class="page-nav" aria-label="Site pages">
{links}
    </nav>
  </header>
  <main id="main-content" class="editorial-main">
    <article class="editorial-content">
{result.stdout.rstrip()}
    </article>
  </main>
  <footer><p>Recipes from The Savoy Cocktail Book.</p></footer>
</body>
</html>
"""


def main() -> int:
    pandoc = shutil.which("pandoc")
    if not pandoc:
        print("Pandoc is required to generate the information pages.", file=sys.stderr)
        return 1
    for slug, title in PAGES.items():
        source = ROOT / "pages" / f"{slug}.md"
        output = ROOT / f"{slug}.html"
        try:
            output.write_text(render_page(slug, title, source, pandoc), encoding="utf-8")
        except (OSError, subprocess.CalledProcessError) as error:
            detail = error.stderr.strip() if isinstance(error, subprocess.CalledProcessError) and error.stderr else str(error)
            print(f"Could not generate {output.name}: {detail}", file=sys.stderr)
            return 1
        print(f"Generated {output.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
